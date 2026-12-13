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

        sched_cols = {
            row[1]
            for row in conn.exec_driver_sql("PRAGMA table_info(scheduled_meetings)").fetchall()
        }
        if sched_cols and "talking_points" not in sched_cols:
            conn.exec_driver_sql(
                "ALTER TABLE scheduled_meetings ADD COLUMN talking_points TEXT"
            )

        ai_info = conn.exec_driver_sql("PRAGMA table_info(action_items)").fetchall()
        if ai_info:
            ai_cols = {row[1]: row for row in ai_info}
            meeting_col = ai_cols.get("meeting_id")
            needs_rebuild = (meeting_col is not None and meeting_col[3] == 1) or (
                "description" not in ai_cols
            )
            if needs_rebuild:
                conn.exec_driver_sql("PRAGMA foreign_keys=OFF")
                conn.exec_driver_sql(
                    """
                    CREATE TABLE action_items_new (
                        id INTEGER NOT NULL PRIMARY KEY,
                        meeting_id INTEGER REFERENCES meetings(id) ON DELETE CASCADE,
                        text TEXT NOT NULL,
                        description TEXT,
                        status VARCHAR(32) NOT NULL DEFAULT 'todo',
                        assignee VARCHAR(120),
                        due_date VARCHAR(64),
                        is_completed BOOLEAN NOT NULL DEFAULT 0,
                        created_at DATETIME NOT NULL
                    )
                    """
                )
                has_desc = "description" in ai_cols
                has_status = "status" in ai_cols
                desc_expr = "description" if has_desc else "NULL"
                status_expr = (
                    "status"
                    if has_status
                    else "CASE WHEN is_completed = 1 THEN 'done' ELSE 'todo' END"
                )
                conn.exec_driver_sql(
                    f"""
                    INSERT INTO action_items_new (id, meeting_id, text, description, status, assignee, due_date, is_completed, created_at)
                    SELECT id, meeting_id, text, {desc_expr}, {status_expr}, assignee, due_date, is_completed, created_at
                    FROM action_items
                    """
                )
                conn.exec_driver_sql("DROP TABLE action_items")
                conn.exec_driver_sql("ALTER TABLE action_items_new RENAME TO action_items")
                conn.exec_driver_sql("CREATE INDEX IF NOT EXISTS ix_action_items_id ON action_items (id)")
                conn.exec_driver_sql("CREATE INDEX IF NOT EXISTS ix_action_items_meeting_id ON action_items (meeting_id)")
                conn.exec_driver_sql("PRAGMA foreign_keys=ON")


def get_db():
    """FastAPI dependency that yields a database session."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
