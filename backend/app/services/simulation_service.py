"""Simulation Service to safely simulate normal, suspicious, and anomalous network traffic."""
import asyncio
import random
import threading
import time
from datetime import datetime
from typing import Any, Dict, Optional
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.logging import Loggers
from app.models.security_event import SecurityEvent, EventStatus
from app.models.system_config import SystemConfig
from app.database.session import SessionLocal
from app.schemas.simulation import SimulationProfile

logger = Loggers.simulation
settings = get_settings()


class SimulationService:
    """Manages the background thread simulating safe network flow traffic."""

    def __init__(self, ml_service=None, risk_engine=None, alert_service=None, ws_manager=None):
        self.ml_service = ml_service
        self.risk_engine = risk_engine
        self.alert_service = alert_service
        self.ws_manager = ws_manager

        # Thread management
        self._thread: Optional[threading.Thread] = None
        self._stop_event = threading.Event()
        self._lock = threading.Lock()

        # State counters
        self.is_running = False
        self.active_profile: Optional[SimulationProfile] = None
        self.events_generated = 0
        self.avg_risk_sum = 0.0

        # Scan state (to simulate sequential port scanning)
        self._current_scan_port = 20

    def set_services(self, ml_service, risk_engine, alert_service, ws_manager):
        """Register required services for simulation evaluation and broadcasting."""
        self.ml_service = ml_service
        self.risk_engine = risk_engine
        self.alert_service = alert_service
        self.ws_manager = ws_manager

    def get_status(self) -> Dict[str, Any]:
        """Return the current simulator runtime status."""
        with self._lock:
            avg_risk = 0.0
            if self.events_generated > 0:
                avg_risk = self.avg_risk_sum / self.events_generated

            return {
                "is_running": self.is_running,
                "active_profile": self.active_profile,
                "events_generated": self.events_generated,
                "avg_risk_score": avg_risk,
                "interval_ms": settings.simulation_interval_ms,
            }

    def start_simulation(self, profile: SimulationProfile, interval_ms: Optional[int] = None) -> bool:
        """Start the background network traffic simulation generator thread."""
        with self._lock:
            if self.is_running:
                logger.warning("Simulation is already running. Stop it first.")
                return False

            self.is_running = True
            self.active_profile = profile
            self._stop_event.clear()

            # Set custom interval if provided
            run_interval = interval_ms or settings.simulation_interval_ms

            self._thread = threading.Thread(
                target=self._run_simulation_loop,
                args=(profile, run_interval),
                daemon=True,
            )
            self._thread.start()
            logger.info("Simulation background thread started", profile=profile, interval_ms=run_interval)
            return True

    def stop_simulation(self) -> bool:
        """Stop the active simulation background generator thread."""
        with self._lock:
            if not self.is_running:
                return False

            self._stop_event.set()
            self.is_running = False
            self.active_profile = None
            logger.info("Simulation background thread stop requested")
            return True

    def _run_simulation_loop(self, profile: SimulationProfile, interval_ms: int):
        """Target loop for background traffic generator thread."""
        interval_s = interval_ms / 1000.0
        db: Session = SessionLocal()

        try:
            while not self._stop_event.is_set():
                # Generate synthetic network flow event
                event_data = self._generate_simulated_event(profile)

                # Evaluate event via ML Service
                ml_pred, ml_score, deviations = self.ml_service.analyze_event(event_data)

                # Evaluate risk and severity via Risk Engine
                risk_score, severity, classification, risk_breakdown = self.risk_engine.calculate_risk(
                    event_data, ml_score, db
                )

                # Generate natural language explanation for why this event was classified
                from app.services.explanation_service import ExplanationService
                expl_service = ExplanationService()
                explanation = expl_service.generate_explanation(
                    event_data, ml_pred, ml_score, risk_score, severity, classification, deviations, risk_breakdown
                )

                # Create and save SecurityEvent model
                event = SecurityEvent(
                    timestamp=datetime.utcnow(),
                    source_ip=event_data["source_ip"],
                    destination_ip=event_data["destination_ip"],
                    source_port=event_data["source_port"],
                    destination_port=event_data["destination_port"],
                    protocol=event_data["protocol"],
                    features=event_data["features"],
                    anomaly_score=ml_score,
                    prediction=ml_pred,
                    risk_score=risk_score,
                    severity=severity,
                    classification=classification,
                    explanation=explanation,
                    status=EventStatus.NEW,
                )

                db.add(event)
                db.commit()
                db.refresh(event)

                # Check if alert needs to be generated and broadcasted
                self.alert_service.check_and_create_alert(event, db)

                # Update local stats counter
                with self._lock:
                    self.events_generated += 1
                    self.avg_risk_sum += risk_score

                # Broadcast raw event to WebSockets
                if self.ws_manager:
                    self.ws_manager.broadcast({
                        "type": "NEW_EVENT",
                        "data": event.to_dict()
                    })

                # Sleep until next event interval
                time.sleep(interval_s)

        except Exception as e:
            logger.error("Error in simulation background thread", error=str(e))
        finally:
            db.close()
            with self._lock:
                self.is_running = False
                self.active_profile = None

    def _generate_simulated_event(self, profile: SimulationProfile) -> Dict[str, Any]:
        """Generate network data based on the chosen profile."""
        protocols = ["TCP", "UDP", "ICMP"]
        common_ports = [80, 443, 53, 22, 123]

        # Normal internal IP range
        src_ip = f"192.168.1.{random.randint(10, 250)}"
        dest_ip = f"10.0.0.{random.randint(10, 250)}"

        # Default features
        features = {
            "flow_duration": float(random.randint(100, 5000)),
            "total_forward_packets": float(random.randint(1, 15)),
            "total_backward_packets": float(random.randint(1, 15)),
            "forward_packet_length": float(random.randint(40, 1000)),
            "backward_packet_length": float(random.randint(40, 1000)),
            "packet_length_mean": float(random.randint(60, 500)),
            "packet_length_std": float(random.randint(10, 150)),
            "flow_bytes_s": float(random.randint(100, 10000)),
            "flow_packets_s": float(random.randint(1, 50)),
            "destination_port": float(random.choice(common_ports)),
            "source_port": float(random.randint(49152, 65535)),
            "protocol": 6.0,  # TCP default
            "idle_time": float(random.randint(0, 1000)),
            "active_time": float(random.randint(100, 5000)),
            "connection_frequency": float(random.randint(1, 5)),
        }

        # Override defaults based on profiles
        if profile == SimulationProfile.NORMAL:
            protocol = random.choice(["TCP", "TCP", "UDP", "ICMP"])
            dest_port = random.choice([80, 443, 53]) if protocol != "ICMP" else 0
            features["protocol"] = 6.0 if protocol == "TCP" else (17.0 if protocol == "UDP" else 1.0)
            features["destination_port"] = float(dest_port)

        elif profile == SimulationProfile.SUSPICIOUS:
            # Simulate a port scan or brute force
            protocol = "TCP"
            src_ip = f"198.51.100.{random.randint(10, 99)}"  # Simulated external suspicious range
            
            # Increment port sequentially to simulate horizontal scanning
            self._current_scan_port += random.choice([1, 2, 5])
            if self._current_scan_port > 1024:
                self._current_scan_port = 20
                
            dest_port = self._current_scan_port
            features["protocol"] = 6.0
            features["destination_port"] = float(dest_port)
            features["connection_frequency"] = float(random.randint(30, 80))  # High rate
            features["flow_duration"] = float(random.randint(5, 50))  # Quick requests
            features["total_forward_packets"] = 1.0  # Just syn request
            features["total_backward_packets"] = 0.0

        elif profile == SimulationProfile.UNKNOWN_ATTACK:
            # Simulate a zero-day / anomalous traffic spike (highly deviated features)
            # Toggles between High Alert (Risk 50-74) and Critical Alert (Risk 75-100)
            is_critical = random.choice([True, False])
            
            protocol = random.choice(["TCP", "UDP"])
            dest_port = random.randint(45000, 50000)  # Random high port
            
            if is_critical:
                src_ip = f"203.0.113.{random.randint(50, 99)}"  # Simulated zero-day external threat IP (Critical)
            else:
                src_ip = f"203.0.113.{random.randint(10, 49)}"  # Simulated zero-day external threat IP (High)
            
            features["protocol"] = 6.0 if protocol == "TCP" else 17.0
            features["destination_port"] = float(dest_port)
            
            # Behavioral active/idle ratio anomaly setup (adds +20 behavioral score)
            features["active_time"] = 15000.0
            features["idle_time"] = 100.0  # ratio = 150 (extremely anomalous)

            if is_critical:
                # Highly anomalous outliers to guarantee Critical level (Risk >= 75)
                features["flow_duration"] = 600000.0  # Huge duration
                features["total_forward_packets"] = 2500.0  # Massive packet storm (+25 traffic score)
                features["total_backward_packets"] = 1500.0  # (+25 traffic score)
                features["forward_packet_length"] = 80000.0
                features["flow_bytes_s"] = 15000000.0  # (+25 traffic score)
                features["flow_packets_s"] = 8000.0    # (+25 traffic score)
                features["connection_frequency"] = 100.0 # High frequency (+5 risk score)
            else:
                # Outliers scoped to guarantee High level (50 <= Risk < 75)
                features["flow_duration"] = 120000.0
                features["total_forward_packets"] = 300.0  # Under 500 packets (0 traffic score contribution)
                features["total_backward_packets"] = 100.0  # (0 traffic score contribution)
                features["forward_packet_length"] = 5000.0
                features["flow_bytes_s"] = 250000.0  # Under 500KB/s (0 traffic score contribution)
                features["flow_packets_s"] = 400.0   # Under 1000/s (0 traffic score contribution)
                features["connection_frequency"] = 45.0  # Moderate frequency

        event_proto = "TCP" if features["protocol"] == 6.0 else ("UDP" if features["protocol"] == 17.0 else "ICMP")
        
        return {
            "source_ip": src_ip,
            "destination_ip": dest_ip,
            "source_port": int(features["source_port"]),
            "destination_port": int(features["destination_port"]),
            "protocol": event_proto,
            "features": features,
        }
