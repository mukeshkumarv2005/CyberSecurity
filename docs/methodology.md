# Detection & Training Methodology

This document details the operational methodology of the IDS pipeline.

---

## Analysis Pipeline

```text
  CSV Import / Live Event
             │
             ▼
 ┌──────────────────────┐
 │   Data Cleaning      │  -> Replaces infinities and NaNs, maps protocol strings
 └──────────┬───────────┘
            ▼
 ┌──────────────────────┐
 │  Feature Scaling     │  -> Applies StandardScaler using training baselines
 └──────────┬───────────┘
            ▼
 ┌──────────────────────┐
 │  Anomaly Detection   │  -> Isolation Forest infers anomaly score
 └──────────┬───────────┘
            ▼
 ┌──────────────────────┐
 │  Risk Evaluation     │  -> Weighted average of ML score and rule heuristics
 └──────────┬───────────┘
            ▼
 ┌──────────────────────┐
 │  Insight Generation  │  -> Extracts Z-Score deviations and generates explanations
 └──────────┬───────────┘
            ▼
 ┌──────────────────────┐
 │   State Persistence  │  -> Logs SecurityEvent, escalating to Alerts if Critical
 └──────────┬───────────┘
            ▼
 ┌──────────────────────┐
 │ Real-Time Broadcast  │  -> WebSocket pushes event to Recharts frontend dashboard
 └──────────────────────┘
```

---

## Training Methodology

Model training follows a structured batch process:
1. **Selection**: User points the model manager to a dataset CSV path (e.g. `./data/sample/sample_dataset.csv`).
2. **Extraction & Partitioning**: Extracts features and splits normal vs anomalous elements. Baseline statistics (mean and standard deviation) are extracted only from the normal samples.
3. **Serialization**: The fitted `StandardScaler` and `IsolationForest` instances are serialized to disk using `joblib` along with a `metadata.json` detailing the baseline parameters.
4. **Activation**: The loaded service singletons are refreshed, making the newly trained model immediately active for incoming REST packet queries.
