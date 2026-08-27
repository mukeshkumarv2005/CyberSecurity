"""Machine Learning Service for model training, inference, and explanations."""
import json
import os
import time
from typing import Any, Dict, List, Optional, Tuple
import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import IsolationForest
from sklearn.preprocessing import StandardScaler

from app.core.config import get_settings
from app.core.logging import Loggers
from app.models.model_version import ModelVersion
from app.database.session import get_db_context

logger = Loggers.ml
settings = get_settings()

# Default feature keys we expect to extract/process for network flow classification
FEATURE_COLUMNS = [
    "flow_duration",
    "total_forward_packets",
    "total_backward_packets",
    "forward_packet_length",
    "backward_packet_length",
    "packet_length_mean",
    "packet_length_std",
    "flow_bytes_s",
    "flow_packets_s",
    "destination_port",
    "source_port",
    "protocol",
    "idle_time",
    "active_time",
    "connection_frequency",
]


class MLService:
    """Service to manage machine learning model lifecycle (training, predictions, metrics)."""

    def __init__(self):
        self.model: Optional[IsolationForest] = None
        self.scaler: Optional[StandardScaler] = None
        self.metadata: Dict[str, Any] = {}
        self.active_version: Optional[str] = None
        self.load_active_model()

    def load_active_model(self) -> bool:
        """Load the currently active ML model and scaler from files."""
        try:
            model_path = settings.model_path
            scaler_path = settings.scaler_path
            meta_path = settings.model_metadata_path

            if os.path.exists(model_path) and os.path.exists(scaler_path) and os.path.exists(meta_path):
                self.model = joblib.load(model_path)
                self.scaler = joblib.load(scaler_path)
                with open(meta_path, "r") as f:
                    self.metadata = json.load(f)
                self.active_version = self.metadata.get("version", "unknown")
                logger.info("Loaded active model", version=self.active_version)
                return True
            else:
                logger.warning(
                    "Model files do not exist, ML detection will be inactive until trained",
                    model_path=model_path,
                    scaler_path=scaler_path,
                    meta_path=meta_path,
                )
                self.model = None
                self.scaler = None
                self.metadata = {}
                self.active_version = None
                return False
        except Exception as e:
            logger.error("Failed to load model", error=str(e))
            self.model = None
            self.scaler = None
            self.metadata = {}
            self.active_version = None
            return False

    def clean_and_prepare_df(
        self, df: pd.DataFrame, feature_cols: List[str]
    ) -> Tuple[pd.DataFrame, pd.Series]:
        """Clean dataset by handling missing values, infinity, duplicates, and labels."""
        # Check if label exists for supervised metrics evaluation
        label_col = None
        for col in ["label", "is_anomaly", "Class", "class"]:
            if col in df.columns:
                label_col = col
                break

        labels = df[label_col] if label_col is not None else pd.Series(dtype=int)

        # Make sure we have the required columns
        for col in feature_cols:
            if col not in df.columns:
                # Add default zero column if missing
                df[col] = 0.0

        df_features = df[feature_cols].copy()

        # Handle Protocols (map text protocol to standard port/protocol codes)
        import pandas.api.types as ptypes
        if not ptypes.is_numeric_dtype(df_features["protocol"]):
            df_features["protocol"] = df_features["protocol"].apply(self._encode_protocol)

        # Force convert all features to numeric type to prevent pandas string reduction errors
        for col in feature_cols:
            df_features[col] = pd.to_numeric(df_features[col], errors="coerce")

        # Replace inf with NaN, then fill NaN with mean values
        df_features = df_features.replace([np.inf, -np.inf], np.nan)
        df_features = df_features.fillna(df_features.mean().fillna(0.0))

        return df_features, labels

    def _encode_protocol(self, protocol_str: Any) -> float:
        """Encode protocol strings to numeric standard protocol numbers."""
        if not isinstance(protocol_str, str):
            return float(protocol_str or 0)
        p_lower = protocol_str.lower()
        if "tcp" in p_lower:
            return 6.0
        elif "udp" in p_lower:
            return 17.0
        elif "icmp" in p_lower:
            return 1.0
        return 0.0

    def train_model(
        self,
        dataset_path: str,
        contamination: float = 0.1,
        n_estimators: int = 200,
        max_samples: Any = "auto",
        feature_cols: Optional[List[str]] = None,
        test_size: float = 0.2,
        version: Optional[str] = None,
    ) -> Dict[str, Any]:
        """Train a new Isolation Forest model on the provided CSV file path."""
        start_time = time.time()
        if not feature_cols:
            feature_cols = FEATURE_COLUMNS

        if not os.path.exists(dataset_path):
            raise FileNotFoundError(f"Dataset file not found: {dataset_path}")

        # Load CSV dataset
        logger.info("Reading dataset CSV file", path=dataset_path)
        df = pd.read_csv(dataset_path)

        # Clean and extract features
        df_clean, labels = self.clean_and_prepare_df(df, feature_cols)
        n_samples = len(df_clean)

        # Baseline statistics (normal traffic mean & standard deviation)
        # In case we have labels, only use normal traffic for baselines
        normal_idx = labels != 1 if not labels.empty else pd.Series(True, index=df_clean.index)
        baselines = {}
        for col in feature_cols:
            normal_data = df_clean.loc[normal_idx, col]
            baselines[col] = {
                "mean": float(normal_data.mean()) if not normal_data.empty else 0.0,
                "std": float(normal_data.std()) if not normal_data.empty and len(normal_data) > 1 else 1.0,
            }

        # Initialize and fit scaler
        scaler = StandardScaler()
        X_scaled = scaler.fit_transform(df_clean)

        # Sanitize max_samples if it represents a number
        forest_max_samples = max_samples
        if isinstance(max_samples, str) and max_samples.isdigit():
            forest_max_samples = int(max_samples)
        elif isinstance(max_samples, str) and max_samples.replace(".", "", 1).isdigit():
            forest_max_samples = float(max_samples)

        # Train Isolation Forest
        model = IsolationForest(
            n_estimators=n_estimators,
            contamination=contamination,
            max_samples=forest_max_samples,
            random_state=42,
            n_jobs=-1,
        )

        logger.info("Training Isolation Forest", samples=n_samples, contamination=contamination)
        model.fit(X_scaled)

        # Evaluate model predictions (-1 for anomaly, 1 for normal)
        predictions = model.predict(X_scaled)
        # Compute decision function (raw values; lower is more anomalous)
        raw_scores = model.decision_function(X_scaled)

        # Convert predictions to binary anomalies (1 = anomaly, 0 = normal) for metric checking
        predicted_anomalies = np.where(predictions == -1, 1, 0)
        n_anomalies = int(np.sum(predicted_anomalies))
        anomaly_rate = float(n_anomalies / n_samples)

        # Basic metrics
        metrics = {
            "n_samples": n_samples,
            "n_features": len(feature_cols),
            "anomaly_rate": anomaly_rate,
            "threshold": float(model.offset_),
        }

        # Compute supervised metrics if labels are present in dataset (1 = anomaly/attack, 0 = normal)
        if not labels.empty:
            try:
                # Convert labels to binary integer values (1/0)
                y_true = np.where(labels == 1, 1, 0)
                y_pred = predicted_anomalies

                tp = int(np.sum((y_true == 1) & (y_pred == 1)))
                fp = int(np.sum((y_true == 0) & (y_pred == 1)))
                fn = int(np.sum((y_true == 1) & (y_pred == 0)))
                tn = int(np.sum((y_true == 0) & (y_pred == 0)))

                precision = float(tp / (tp + fp)) if (tp + fp) > 0 else 0.0
                recall = float(tp / (tp + fn)) if (tp + fn) > 0 else 0.0
                f1 = float(2 * precision * recall / (precision + recall)) if (precision + recall) > 0 else 0.0

                metrics.update({
                    "precision": precision,
                    "recall": recall,
                    "f1_score": f1,
                    "true_positive": tp,
                    "false_positive": fp,
                    "false_negative": fn,
                    "true_negative": tn,
                })
                logger.info("Evaluated model with ground truth labels", precision=precision, recall=recall, f1=f1)
            except Exception as eval_err:
                logger.warning("Failed to evaluate ground-truth metrics", error=str(eval_err))

        training_time = time.time() - start_time
        version_str = version or f"v_{int(start_time)}"

        # Prepare directories for saving models
        os.makedirs(os.path.dirname(settings.model_path), exist_ok=True)
        os.makedirs(os.path.dirname(settings.model_metadata_path), exist_ok=True)

        # Save model and scaler paths
        joblib.dump(model, settings.model_path)
        joblib.dump(scaler, settings.scaler_path)

        # Save metadata JSON file
        metadata = {
            "version": version_str,
            "trained_at": time.strftime("%Y-%m-%d %H:%M:%S"),
            "dataset": os.path.basename(dataset_path),
            "training_samples": n_samples,
            "feature_count": len(feature_cols),
            "features": feature_cols,
            "metrics": metrics,
            "baselines": baselines,
        }

        with open(settings.model_metadata_path, "w") as f:
            json.dump(metadata, f, indent=4)

        # Load trained model to memory
        self.model = model
        self.scaler = scaler
        self.metadata = metadata
        self.active_version = version_str

        # Log to Database ModelVersion
        with get_db_context() as db:
            # Mark other versions as inactive
            db.query(ModelVersion).update({ModelVersion.is_active: 0})

            # Create or update version entry
            db_model_ver = ModelVersion(
                model_name="IsolationForest",
                version=version_str,
                dataset=os.path.basename(dataset_path),
                training_samples=n_samples,
                feature_count=len(feature_cols),
                metrics=metrics,
                model_path=settings.model_path,
                scaler_path=settings.scaler_path,
                training_config={
                    "contamination": contamination,
                    "n_estimators": n_estimators,
                    "max_samples": str(max_samples),
                },
                is_active=1,
                status="trained",
                notes=f"Trained in {training_time:.2f} seconds.",
            )
            db.add(db_model_ver)

        logger.info("Successfully trained and saved model version", version=version_str, time_s=training_time)
        return {
            "success": True,
            "version": version_str,
            "message": "Model trained successfully.",
            "training_time_seconds": training_time,
            "metrics": metrics,
            "training_samples": n_samples,
            "feature_count": len(feature_cols),
        }

    def analyze_event(
        self, event_features: Dict[str, Any]
    ) -> Tuple[int, float, List[Dict[str, Any]]]:
        """Analyze an incoming event's features.

        Returns prediction (-1 for anomalous, 1 for normal), normalized anomaly score,
        and list of feature deviations.
        """
        if self.model is None or self.scaler is None:
            # Fallback when model is not trained: return normal baseline (1) and 0 anomaly score
            return 1, 0.0, []

        feature_cols = self.metadata.get("features", FEATURE_COLUMNS)
        baselines = self.metadata.get("baselines", {})

        # Extract values in correct order
        values = []
        deviations = []

        for col in feature_cols:
            val = event_features.get(col, 0.0)
            if col == "protocol" and isinstance(val, str):
                val = self._encode_protocol(val)

            val_float = float(val)
            values.append(val_float)

            # Compute z-score deviation from training baseline
            stats = baselines.get(col, {"mean": 0.0, "std": 1.0})
            mean = stats.get("mean", 0.0)
            std = stats.get("std", 1.0)
            if std == 0.0:
                std = 1.0

            z_score = (val_float - mean) / std
            deviation_score = abs(z_score)

            # Build deviation descriptions for significant outliers
            desc = ""
            if deviation_score > 2.0:
                direction = "elevated" if z_score > 0 else "reduced"
                desc = f"Feature '{col}' value {val_float} is significantly {direction} compared to baseline (z-score: {z_score:.2f})"

            deviations.append({
                "feature": col,
                "value": val_float,
                "baseline_mean": mean,
                "baseline_std": std,
                "deviation_score": deviation_score,
                "description": desc,
            })

        # Scale features and run inference
        X = np.array([values])
        X_scaled = self.scaler.transform(X)

        prediction = int(self.model.predict(X_scaled)[0])
        # decision_function outputs negative values for anomalies and positive for normal samples
        raw_score = float(self.model.decision_function(X_scaled)[0])

        # Normalize score to [0, 1] range representing how anomalous it is.
        # Isolation Forest offset_ defines the anomaly threshold.
        threshold = float(self.model.offset_)  # Usually negative, around -0.1
        
        # Calculate a mapping where:
        # If raw_score == threshold, score = 0.5
        # If raw_score < threshold, score is in [0.5, 1.0] (high anomaly)
        # If raw_score > threshold, score is in [0.0, 0.5] (normal)
        if raw_score < threshold:
            # Map values below threshold to 0.5 - 1.0
            diff = threshold - raw_score
            normalized_score = 0.5 + 0.5 * (1.0 - np.exp(-diff * 5.0))
        else:
            # Map values above threshold to 0.0 - 0.5
            diff = raw_score - threshold
            normalized_score = 0.5 * np.exp(-diff * 5.0)

        # Sort feature deviations by deviation score descending
        significant_deviations = [d for d in deviations if d["deviation_score"] > 2.0]
        significant_deviations.sort(key=lambda x: x["deviation_score"], reverse=True)

        return prediction, normalized_score, significant_deviations
