"""Health check API endpoint."""
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import text

from app.api.deps import get_database, ml_service

router = APIRouter()


@router.get("")
def get_health(db: Session = Depends(get_database)):
    """Retrieve application status and active model states."""
    db_ok = False
    try:
        db.execute(text("SELECT 1"))
        db_ok = True
    except Exception:
        db_ok = False

    return {
        "status": "healthy" if db_ok else "degraded",
        "database": "connected" if db_ok else "disconnected",
        "ml_model": {
            "is_loaded": ml_service.model is not None,
            "active_version": ml_service.active_version,
        },
    }
