# API Documentation

This document describes the REST routes and WebSocket endpoints.

---

## 1. System Health

### `GET /api/health`
* **Description**: Returns database and active ML model version status.
* **Response**:
```json
{
  "status": "healthy",
  "database": "connected",
  "ml_model": {
    "is_loaded": true,
    "active_version": "v1.0.0"
  }
}
```

---

## 2. Event Logging and Analytics

### `GET /api/events`
* **Description**: Queries historical logs. Supports filters (`source_ip`, `destination_ip`, `severity`, `classification`, `page`, `page_size`).

### `POST /api/events/analyze`
* **Description**: Evaluates a single event, saves it, creates alerts if needed, and broadcasts it over WebSockets.

### `POST /api/events/bulk-analyze`
* **Description**: Batch processes network events.

### `GET /api/analytics/summary`
* **Description**: Aggregates all KPI timelines, risk distributions, protocol charts, and IP metrics for single-call chart rendering.

---

## 3. Alerts Management

### `GET /api/alerts`
* **Description**: List active alerts.

### `PATCH /api/alerts/{id}/acknowledge`
* **Description**: Acknowledges an alert by ID, updating the status to "acknowledged".

---

## 4. Machine Learning Controls

### `POST /api/ml/train`
* **Description**: Trains a new model.

### `GET /api/ml/status`
* **Description**: Returns metadata of the active model.

### `GET /api/ml/metrics`
* **Description**: Returns model evaluation parameters and baselines.

---

## 5. Threat Simulation

### `POST /api/simulation/start`
* **Description**: Starts background traffic simulator using the chosen profile.

### `POST /api/simulation/stop`
* **Description**: Stops background traffic generation.

---

## 6. Real-Time WebSockets

### `/ws/events`
* **Protocol**: WebSocket
* **Description**: Emits JSON updates when new events or alerts are processed:
  * `NEW_EVENT`: Broadcasts SecurityEvent payload.
  * `NEW_ALERT`: Broadcasts Alert payload.
  * `ALERT_UPDATED`: Broadcasts Acknowledged Alert status updates.
