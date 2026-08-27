"""FastAPI Application Entrypoint."""
import os
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager

from app.core.config import get_settings
from app.core.logging import configure_logging, Loggers
from app.database.session import init_db
from app.models.system_config import SystemConfig, DEFAULT_CONFIGS
from app.database.session import SessionLocal
from app.api.router import api_router
from app.api.deps import ws_manager, ml_service

logger = Loggers.app
settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Lifecycle events listener for database and model initialization."""
    # 1. Startup Logic
    configure_logging()
    logger.info("Initializing system startup workflows")

    # Initialize SQL database tables
    try:
        init_db()
        db = SessionLocal()
        try:
            # Seed default system configs (risk thresholds, weights) if empty
            for conf in DEFAULT_CONFIGS:
                exists = db.query(SystemConfig).filter(SystemConfig.key == conf["key"]).first()
                if not exists:
                    logger.info("Seeding default config", key=conf["key"])
                    item = SystemConfig(
                        key=conf["key"],
                        value=conf["value"],
                        description=conf["description"],
                        category=conf["category"],
                    )
                    db.add(item)
            db.commit()
        finally:
            db.close()
    except Exception as e:
        logger.error("Failed to initialize database tables or seed configurations", error=str(e))

    # Preload the ML model to memory
    ml_service.load_active_model()

    logger.info("System startup workflows completed successfully")
    yield

    # 2. Shutdown Logic
    logger.info("Shutting down application")


app = FastAPI(
    title="AI-Based Zero-Day Attack Detection & Risk Prediction System",
    description="Defense system combining Isolation Forest ML models and security rule heuristics to predict unknown threats.",
    version="1.0.0",
    lifespan=lifespan,
)

# Apply CORS middleware config
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount REST API endpoints
app.include_router(api_router, prefix="/api")


# Mount Real-time event broadcasting WebSocket
@app.websocket("/ws/events")
async def websocket_endpoint(websocket: WebSocket):
    """Handle connection lifecycle and heartbeats for real-time client alerts."""
    await ws_manager.connect(websocket)
    try:
        while True:
            # Receive text block (standard connection keeps alive ping/pong)
            data = await websocket.receive_text()
            # Send standard ping-pong checks
            if data == "ping":
                await websocket.send_text("pong")
    except WebSocketDisconnect:
        ws_manager.disconnect(websocket)
    except Exception as e:
        Loggers.websocket.warning("Error in WebSocket connection thread", error=str(e))
        ws_manager.disconnect(websocket)
