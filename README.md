# AI-Based Zero-Day Attack Detection & Risk Prediction System

An intelligent, defensive cybersecurity platform designed to identify unknown ("zero-day") network attacks by detecting anomalous statistical behaviors rather than relying strictly on known threat signatures.

---

## 1. Project Overview
Most traditional Intrusion Detection Systems (IDS) fail to catch zero-day attacks because they scan for specific, pre-compiled signatures. This project solves this limitation by using an **unsupervised Isolation Forest model** alongside a heuristic **Risk Engine**. It analyzes packet flows, flags abnormalities (deviating by more than $2\sigma$ from baseline), calculates a dynamic risk index (0–100), and explains decisions through Explainable AI (Z-Score Feature Deviations) on a real-time SOC dashboard.

---

## 2. Core Features
* **ML Anomaly Detection**: Unsupervised Isolation Forest dynamically checks for network flow outliers.
* **Multi-Factor Heuristic Risk Engine**: Computes overall risk using ML anomaly index (50%), Subnet footprint behavior (20%), Traffic exfiltration/DOS volumes (15%), Port/protocol risks (10%), and connection frequency sweeps (5%).
* **Explainable AI (XAI)**: Provides z-score breakdowns showing which features caused the alert.
* **Safe Simulation Console**: Simulates normal traffic, scan sweeps, and zero-day packet storms locally without running real exploits or hitting external IPs.
* **Real-time SOC Dashboard**: Timeline graphs, pie charts, and event lists update instantly via WebSockets.
* **Alert Center**: Allows security analysts to view, filter, and acknowledge active incidents.
* **Model Manager**: Allows uploading datasets, configuring contamination parameters, and retraining models.

---

## 3. Technology Stack
* **Frontend**: React, TypeScript, Vite, Tailwind CSS, Recharts, Lucide Icons, Axios.
* **Backend**: Python, FastAPI, Uvicorn, SQLAlchemy, Pydantic.
* **Machine Learning**: Scikit-Learn, Pandas, NumPy, Joblib.
* **Database**: SQLite.
* **Communications**: WebSockets.

---

## 4. Project Structure
```text
zero-day-detection/
├── backend/
│   ├── app/
│   │   ├── api/          # FastAPI routers and deps
│   │   ├── core/         # Settings and structured log config
│   │   ├── database/     # DB session manager
│   │   ├── models/       # SQLAlchemy ORM declarations
│   │   ├── schemas/      # Pydantic schema validation
│   │   ├── services/     # ML, Risk, Simulation, Alert cores
│   │   ├── websocket/    # WS connection manager
│   │   └── main.py       # API lifespans and mounting
│   ├── data/             # SQLite DB and sample CSV files
│   ├── models/           # Serialized joblibs and metadata JSONs
│   ├── scripts/          # Dataset compile script
│   ├── tests/            # Pytest test cases
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── hooks/        # useWebSocket custom connection hook
│   │   ├── layouts/      # Sidebar Layout container
│   │   ├── pages/        # Dashboard, Log grid, Investigation panel
│   │   ├── services/     # Axios api module
│   │   ├── types/        # TS interfaces
│   │   └── App.tsx       # State router and WS orchestrator
│   ├── package.json
│   └── tailwind.config.js
├── docs/                 # Architecture, ML model, methodology markdown files
└── docker-compose.yml
```

---

## 5. Quick Start Instructions

### Prerequisites
* Python 3.12+ (Python 3.14 compatible)
* Node.js 18+
* Git (optional)

### Setup Backend
1. Navigate to the backend folder:
   ```bash
   cd backend
   ```
2. Create and activate a virtual environment:
   ```bash
   python -m venv .venv
   # Windows:
   .venv\Scripts\activate
   # Linux/Mac:
   source .venv/bin/activate
   ```
3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Create sample dataset CSV:
   ```bash
   python scripts/generate_sample_data.py
   ```
5. Initialize the database and train the active model:
   ```bash
   python -c "from app.database.session import init_db; init_db(); from app.api.deps import ml_service; ml_service.train_model('./data/sample/sample_dataset.csv', version='v1.0.0')"
   ```
6. Start the API server:
   ```bash
   uvicorn app.main:app --reload
   ```
   Backend runs at `http://localhost:8000`. API documentation is available at `http://localhost:8000/docs`.

### Setup Frontend
1. Open a new terminal and navigate to the frontend folder:
   ```bash
   cd frontend
   ```
2. Install packages:
   ```bash
   npm install
   ```
3. Run the development server:
   ```bash
   npm run dev
   ```
   Frontend runs at `http://localhost:5173`.

---

## 6. Docker Deployment (Optional)
Deploy both layers using Docker Compose:
```bash
docker-compose up --build
```
* **Frontend Dashboard**: Open `http://localhost`.
* **Backend API**: Accessible at `http://localhost:8000/docs`.

---

## 7. Verification and Testing
Execute the test suite (covering endpoints, ML prep, and risk calculations):
```bash
cd backend
.venv\Scripts\python -m pytest -v
```

---

## 8. Academic Limitations & Warnings
* **Zero-Day Labeling**: An anomaly detector flags statistical outliers. A flagged outlier represents **anomalous behavior** that could indicate an unknown attack, not mathematical proof of an exploit.
* **Safe Simulation**: The simulator generates traffic entirely in memory and stores it in SQLite. No real port scans or exploit payloads are executed.
