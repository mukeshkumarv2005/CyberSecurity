"""FastAPI dependency injection and service singletons."""
from sqlalchemy.orm import Session
from fastapi import Depends

from app.database.session import get_db
from app.websocket.manager import ConnectionManager
from app.services.ml_service import MLService
from app.services.risk_engine import RiskEngine
from app.services.alert_service import AlertService
from app.services.simulation_service import SimulationService

# Singletons for application-wide service usage
ws_manager = ConnectionManager()
ml_service = MLService()
risk_engine = RiskEngine()
alert_service = AlertService(ws_manager=ws_manager)

simulation_service = SimulationService(
    ml_service=ml_service,
    risk_engine=risk_engine,
    alert_service=alert_service,
    ws_manager=ws_manager,
)


def get_database() -> Session:
    """Dependency helper to yield database session local context."""
    db_gen = get_db()
    db = next(db_gen)
    try:
        yield db
    finally:
        try:
            next(db_gen)
        except StopIteration:
            pass
