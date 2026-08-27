"""pytest test configurations and database fixtures."""
import os
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

# Set database path to a file SQLite database for unit testing
DB_FILE = "./test_zeroday.db"
os.environ["DATABASE_URL"] = f"sqlite:///{DB_FILE}"

from app.models import Base
from app.api.deps import get_database
from app.main import app

# Create file-based engine
engine = create_engine(f"sqlite:///{DB_FILE}", connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


@pytest.fixture(scope="function")
def db_session():
    """Create test SQLite tables, yield session, and drop tables/file after test."""
    Base.metadata.create_all(bind=engine)
    session = TestingSessionLocal()
    try:
        yield session
    finally:
        session.close()
        try:
            Base.metadata.drop_all(bind=engine)
        except Exception:
            pass
        # Clean up database file
        if os.path.exists(DB_FILE):
            try:
                os.remove(DB_FILE)
            except Exception:
                pass


@pytest.fixture(scope="function")
def client(db_session):
    """Override get_database dependency with in-memory session and return TestClient."""
    def _get_testing_db():
        try:
            yield db_session
        finally:
            pass

    app.dependency_overrides[get_database] = _get_testing_db
    yield TestClient(app)
    app.dependency_overrides.clear()
