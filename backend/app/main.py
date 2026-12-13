import os
from contextlib import asynccontextmanager
from typing import Optional
from fastapi import Depends, FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session

from .database import Base, SessionLocal, engine, ensure_meeting_media_columns, get_db
from .models import Feedback, Meeting
from .routers import action_items, calendar, chats, meetings, segments
from .schemas import FeedbackCreate, FeedbackOut
from .seed import seed_database


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    ensure_meeting_media_columns()
    db = SessionLocal()
    try:
        seed_database(db)
        first = db.query(Meeting).filter(Meeting.id == 1).first()
        if first and not first.media_path:
            first.media_filename = "sample_meeting.wav"
            first.media_type = "audio/wav"
            first.media_path = "/audio/sample_meeting.wav"
            db.commit()
    finally:
        db.close()
    yield


app = FastAPI(
    title="Fireflies.ai Clone API",
    description="Backend API for Meeting Notes & Transcription Platform (FastAPI + SQLite)",
    version="1.0.0",
    lifespan=lifespan,
)

allowed_origins = [
    o.strip()
    for o in os.getenv("ALLOWED_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000").split(",")
    if o.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(meetings.router)
app.include_router(action_items.router)
app.include_router(segments.router)
app.include_router(calendar.router)
app.include_router(chats.router)


@app.get("/api/health")
def health_check():
    return {"status": "ok", "service": "fireflies-clone-api"}


@app.post("/api/admin/reset-demo")
def reset_demo_data(
    x_admin_token: Optional[str] = Header(default=None),
    db: Session = Depends(get_db),
):
    """
    Reset database to the 5 initial demo meetings.
    Disabled in production by default unless ENABLE_DEMO_RESET=true
    or a valid X-Admin-Token matching ADMIN_RESET_TOKEN is provided.
    """
    enabled = os.getenv("ENABLE_DEMO_RESET", "false").lower() == "true"
    configured_token = os.getenv("ADMIN_RESET_TOKEN", "")
    token_valid = bool(configured_token and x_admin_token == configured_token)
    if not enabled and not token_valid:
        raise HTTPException(
            status_code=403,
            detail="Demo reset endpoint is disabled in production.",
        )
    db.query(Meeting).delete()
    db.commit()
    seed_database(db)
    return {"status": "reset", "meetings_count": db.query(Meeting).count()}


@app.post("/api/feedback", response_model=FeedbackOut, status_code=201)
def submit_feedback(payload: FeedbackCreate, db: Session = Depends(get_db)):
    """Persist user rating and feedback locally in SQLite."""
    entry = Feedback(
        rating=payload.rating,
        comment=payload.comment.strip() if payload.comment else None,
        author_name=payload.author_name or "Richa Kadian",
    )
    db.add(entry)
    db.commit()
    db.refresh(entry)
    return entry
