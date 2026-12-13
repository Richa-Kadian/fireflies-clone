from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import ScheduledMeeting
from ..schemas import ScheduledMeetingCreate, ScheduledMeetingOut, ScheduledMeetingUpdate

router = APIRouter(prefix="/api/scheduled-meetings", tags=["scheduled-meetings"])


@router.get("", response_model=List[ScheduledMeetingOut])
def list_scheduled_meetings(db: Session = Depends(get_db)):
    """Return locally scheduled demo meetings ordered by scheduled_at ascending."""
    return (
        db.query(ScheduledMeeting)
        .order_by(ScheduledMeeting.scheduled_at.asc(), ScheduledMeeting.id.asc())
        .all()
    )


@router.post("", response_model=ScheduledMeetingOut, status_code=201)
def create_scheduled_meeting(
    payload: ScheduledMeetingCreate,
    db: Session = Depends(get_db),
):
    """Create a locally scheduled demo meeting."""
    link = payload.meeting_link.strip() if payload.meeting_link else None
    if link and not (link.startswith("https://") or link.startswith("http://")):
        raise HTTPException(
            status_code=400,
            detail="Meeting link must start with https:// or http://",
        )
    entry = ScheduledMeeting(
        title=payload.title.strip(),
        scheduled_at=payload.scheduled_at,
        duration_minutes=payload.duration_minutes,
        meeting_link=link,
        participants_text=payload.participants_text.strip() if payload.participants_text else None,
        status="upcoming",
    )
    db.add(entry)
    db.commit()
    db.refresh(entry)
    return entry


@router.patch("/{scheduled_id}", response_model=ScheduledMeetingOut)
def update_scheduled_meeting(
    scheduled_id: int,
    payload: ScheduledMeetingUpdate,
    db: Session = Depends(get_db),
):
    """Update a locally scheduled demo meeting."""
    entry = db.query(ScheduledMeeting).filter(ScheduledMeeting.id == scheduled_id).first()
    if not entry:
        raise HTTPException(status_code=404, detail="Scheduled meeting not found")
    if payload.title is not None:
        entry.title = payload.title.strip()
    if payload.scheduled_at is not None:
        entry.scheduled_at = payload.scheduled_at
    if payload.duration_minutes is not None:
        entry.duration_minutes = payload.duration_minutes
    if payload.meeting_link is not None:
        link = payload.meeting_link.strip()
        if link and not (link.startswith("https://") or link.startswith("http://")):
            raise HTTPException(
                status_code=400,
                detail="Meeting link must start with https:// or http://",
            )
        entry.meeting_link = link or None
    if payload.participants_text is not None:
        entry.participants_text = payload.participants_text.strip() or None
    if payload.talking_points is not None:
        entry.talking_points = payload.talking_points.strip() or None
    if payload.status is not None:
        entry.status = payload.status.strip()
    db.commit()
    db.refresh(entry)
    return entry


@router.delete("/{scheduled_id}", status_code=204)
def delete_scheduled_meeting(scheduled_id: int, db: Session = Depends(get_db)):
    """Delete a locally scheduled demo meeting."""
    entry = db.query(ScheduledMeeting).filter(ScheduledMeeting.id == scheduled_id).first()
    if not entry:
        raise HTTPException(status_code=404, detail="Scheduled meeting not found")
    db.delete(entry)
    db.commit()
    return None
