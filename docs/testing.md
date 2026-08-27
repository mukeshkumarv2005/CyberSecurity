# Testing Methodology and Verification

This document summarizes the testing methodology and validation results.

---

## 1. Test Architecture

The project features a comprehensive test suite covering the machine learning pipeline, heuristic risk calculations, database CRUD operations, and FastAPI REST endpoints.

Tests are located in `backend/tests/`:
* `conftest.py`: Defines test client overrides and handles database transaction creation using a local temporary file-based SQLite database (`test_zeroday.db`).
* `test_ml_service.py`: Validates protocol parsing, NaN/Inf data cleaning, and dynamic column alignment.
* `test_risk_engine.py`: Verifies low, medium, and high/critical risk mappings.
* `test_endpoints.py`: Tests API status codes, settings patching, simulator start/stops, and events analysis.

---

## 2. Test Execution Commands

Run tests from the `backend` directory:
```bash
# Run all tests using virtualenv
.venv\Scripts\python -m pytest -v
```

---

## 3. Verification Results

All tests compile and pass successfully:
```text
tests\test_endpoints.py ....                                             [ 44%]
tests\test_ml_service.py ..                                              [ 66%]
tests\test_risk_engine.py ...                                            [100%]

======================= 9 passed, 10 warnings in 2.70s ========================
```
* **Status**: 100% Pass Rate.
* **Database Cleanup**: The `test_zeroday.db` file is automatically cleaned up and deleted upon fixture completion, ensuring no leftover artifacts remain in the repository.
