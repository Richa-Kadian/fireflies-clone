from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker, declarative_base
import os

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./fireflies.db")

connect_args = {"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}

engine = create_engine(DATABASE_URL, connect_args=connect_args)


@event.listens_for(engine, "connect")
def set_sqlite_pragma(dbapi_connection, connection_record):
    """Ensure SQLite enforces foreign key constraints."""
    if DATABASE_URL.startswith("sqlite"):
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()


SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


def ensure_meeting_media_columns():
    """Non-destructive migration adding media & lifecycle columns to existing SQLite DB."""
    if not DATABASE_URL.startswith("sqlite"):
        return
    new_cols = {
        "media_filename": "VARCHAR(255)",
        "media_type": "VARCHAR(120)",
        "media_path": "VARCHAR(500)",
        "processing_status": "VARCHAR(40) NOT NULL DEFAULT 'completed'",
        "processing_error": "TEXT",
        "language": "VARCHAR(80) NOT NULL DEFAULT 'English (Global)'",
        "capture_source": "VARCHAR(60) NOT NULL DEFAULT 'seeded'",
    }
    with engine.begin() as conn:
        existing = {
            row[1]
            for row in conn.exec_driver_sql("PRAGMA table_info(meetings)").fetchall()
        }
        if not existing:
            return
        for col_name, col_def in new_cols.items():
            if col_name not in existing:
                conn.exec_driver_sql(
                    f"ALTER TABLE meetings ADD COLUMN {col_name} {col_def}"
                )


def get_db():
    """FastAPI dependency that yields a database session."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
