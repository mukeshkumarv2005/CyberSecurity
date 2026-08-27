"""Application configuration settings."""
from functools import lru_cache
from typing import List, Optional
from pydantic_settings import BaseSettings, SettingsConfigDict
from pydantic import Field


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    # Database
    database_url: str = "sqlite:///./data/zeroday.db"

    # Model Paths
    model_path: str = "./models/isolation_forest.joblib"
    scaler_path: str = "./models/scaler.joblib"
    model_metadata_path: str = "./models/metadata.json"

    # API
    api_host: str = "0.0.0.0"
    api_port: int = 8000
    api_workers: int = 1

    # CORS
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"

    @property
    def cors_origin_list(self) -> List[str]:
        """Parse CORS origins from comma-separated string."""
        return [origin.strip() for origin in self.cors_origins.split(",")]

    # Logging
    log_level: str = "INFO"
    log_format: str = "json"

    # Risk Engine Weights
    risk_weight_ml_anomaly: float = 0.50
    risk_weight_behavior: float = 0.20
    risk_weight_traffic: float = 0.15
    risk_weight_port_protocol: float = 0.10
    risk_weight_frequency: float = 0.05

    @property
    def risk_weights(self) -> dict:
        """Return risk weights as a dictionary."""
        return {
            "ml_anomaly": self.risk_weight_ml_anomaly,
            "behavior": self.risk_weight_behavior,
            "traffic": self.risk_weight_traffic,
            "port_protocol": self.risk_weight_port_protocol,
            "frequency": self.risk_weight_frequency,
        }

    # Risk Thresholds
    risk_threshold_low: int = 25
    risk_threshold_medium: int = 50
    risk_threshold_high: int = 75

    @property
    def risk_thresholds(self) -> dict:
        """Return risk thresholds as a dictionary."""
        return {
            "low": self.risk_threshold_low,
            "medium": self.risk_threshold_medium,
            "high": self.risk_threshold_high,
        }

    # Simulation
    simulation_interval_ms: int = 1000
    simulation_max_events: int = 1000

    # WebSocket
    ws_heartbeat_interval: int = 30

    # Model Training Defaults
    default_contamination: float = 0.1
    default_n_estimators: int = 200
    default_max_samples: str = "auto"

    # Security
    secret_key: str = "your-secret-key-change-in-production"
    rate_limit_requests: int = 100
    rate_limit_window: int = 60


@lru_cache
def get_settings() -> Settings:
    """Get cached settings instance."""
    return Settings()