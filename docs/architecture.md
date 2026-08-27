# System Architecture

This document describes the structural components, data flow pipelines, and interaction models of the **AI-Based Zero-Day Attack Detection & Risk Prediction System**.

---

## Component Layout

The platform is organized into three central logical layers: the Network Simulation source, the Python-FastAPI ML and Heuristic processing core, and the React-TypeScript SOC inspection dashboard.

```text
  [ Safe Simulator / Client API ]
                 │
                 │ HTTP POST /api/events/analyze
                 ▼
 ┌────────────────────────────────────────┐
 │       PYTHON-FASTAPI BACKEND CORE       │
 │                                        │
 │  ┌──────────────────────────────────┐  │
 │  │        Feature Preprocess        │  │
 │  └─────────────────┬────────────────┘  │
 │                    ▼                   │
 │  ┌──────────────────────────────────┐  │
 │  │      Isolation Forest Model      │  │
 │  └─────────────────┬────────────────┘  │
 │                    ▼                   │
 │  ┌──────────────────────────────────┐  │
 │  │       Risk scoring engine        │  │
 │  └─────────────────┬────────────────┘  │
 │                    ▼                   │
 │  ┌──────────────────────────────────┐  │
 │  │        Explanation Engine        │  │
 │  └─────────────────┬────────────────┘  │
 └────────────────────┼───────────────────┘
                      │
         ┌────────────┴────────────┐
         ▼                         ▼
  ┌──────────────┐          ┌──────────────┐
  │  SQLite DB   │          │  WebSockets  │
  │ (Data Store) │          │ (Broadcasts) │
  └──────────────┘          └──────┬───────┘
                                   │
                                   ▼
                        ┌──────────────────┐
                        │   React Client   │
                        │  (SOC Dashboard) │
                        └──────────────────┘
```

---

## Backend Services Core

### 1. Database Layer (SQLite & SQLAlchemy)
Uses a local file-based database for persistence. Tables are mapped via declarative ORM classes:
* `SecurityEvent`: Stores IP coordinates, protocols, features, calculated anomaly/risk indicators, severity classifications, and natural language explanations.
* `Alert`: Threat logs generated from High/Critical incidents. Supports acknowledgment tracking.
* `ModelVersion`: Logs training configurations (trees count, contamination), dates, datasets, and performance scores.
* `SystemConfig`: Stores adjustable weight factors and severity classification boundaries.

### 2. Machine Learning Pipeline (`ml_service.py`)
Loads trained Isolation Forest models and standardization scaling vectors. Calculates z-score deviations for every incoming packet vector by comparing variables against a saved baseline computed from clean baseline flows.

### 3. Heuristics Risk Engine (`risk_engine.py`)
Combines ML anomaly outputs and network heuristics (ports scanned, protocol mismatches, packet/byte counts) to output an integrated risk score (0-100).

### 4. WebSocket Broadcast (`websocket/manager.py`)
Manages concurrent active connections from frontend clients, pushing fresh events and alert logs in real time.
