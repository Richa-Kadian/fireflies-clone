from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload
from ..database import get_db
from ..models import ActionItem, Meeting
from ..schemas import ActionItemCreate, ActionItemOut, ActionItemUpdate

router = APIRouter(prefix="/api", tags=["action-items"])


def _serialize_task(item: ActionItem) -> ActionItemOut:
    return ActionItemOut(
        id=item.id,
        meeting_id=item.meeting_id,
        meeting_title=item.meeting.title if item.meeting else None,
        text=item.text,
        description=item.description,
        status=item.status or ("done" if item.is_completed else "todo"),
        assignee=item.assignee,
        due_date=item.due_date,
        is_completed=item.is_completed,
        created_at=item.created_at,
    )


@router.get("/tasks", response_model=List[ActionItemOut])
def list_all_tasks(db: Session = Depends(get_db)):
    """List all action items and standalone tasks ordered newest first."""
    items = (
        db.query(ActionItem)
        .options(joinedload(ActionItem.meeting))
        .order_by(ActionItem.created_at.desc(), ActionItem.id.desc())
        .all()
    )
    return [_serialize_task(i) for i in items]


@router.post("/tasks", response_model=ActionItemOut, status_code=201)
def create_standalone_task(payload: ActionItemCreate, db: Session = Depends(get_db)):
    """Create a standalone task (or meeting-linked task if meeting_id is provided)."""
    text = payload.text.strip()
    if not text:
        raise HTTPException(status_code=400, detail="Task title is required.")
    if payload.meeting_id is not None:
        meeting = db.query(Meeting).filter(Meeting.id == payload.meeting_id).first()
        if not meeting:
            raise HTTPException(status_code=404, detail="Meeting not found")

    status = (payload.status or ("done" if payload.is_completed else "todo")).strip()
    is_completed = payload.is_completed or status == "done"

    item = ActionItem(
        meeting_id=payload.meeting_id,
        text=text,
        description=payload.description.strip() if payload.description else None,
        status="done" if is_completed else status,
        assignee=payload.assignee.strip() if payload.assignee else None,
        due_date=payload.due_date.strip() if payload.due_date else None,
        is_completed=is_completed,
    )
    db.add(item)
    db.commit()
    db.refresh(item)
    return _serialize_task(item)


@router.post("/meetings/{meeting_id}/action-items", response_model=ActionItemOut, status_code=201)
def create_action_item(meeting_id: int, payload: ActionItemCreate, db: Session = Depends(get_db)):
    meeting = db.query(Meeting).filter(Meeting.id == meeting_id).first()
    if not meeting:
        raise HTTPException(status_code=404, detail="Meeting not found")

    text = payload.text.strip()
    if not text:
        raise HTTPException(status_code=400, detail="Action item text is required.")

    status = (payload.status or ("done" if payload.is_completed else "todo")).strip()
    is_completed = payload.is_completed or status == "done"

    item = ActionItem(
        meeting_id=meeting_id,
        text=text,
        description=payload.description.strip() if payload.description else None,
        status="done" if is_completed else status,
        assignee=payload.assignee.strip() if payload.assignee else None,
        due_date=payload.due_date.strip() if payload.due_date else None,
        is_completed=is_completed,
    )
    db.add(item)
    db.commit()
    db.refresh(item)
    return _serialize_task(item)


@router.patch("/action-items/{item_id}", response_model=ActionItemOut)
def update_action_item(item_id: int, payload: ActionItemUpdate, db: Session = Depends(get_db)):
    item = (
        db.query(ActionItem)
        .options(joinedload(ActionItem.meeting))
        .filter(ActionItem.id == item_id)
        .first()
    )
    if not item:
        raise HTTPException(status_code=404, detail="Action item not found")

    if payload.text is not None:
        cleaned = payload.text.strip()
        if not cleaned:
            raise HTTPException(status_code=400, detail="Task title cannot be empty.")
        item.text = cleaned
    if payload.description is not None:
        item.description = payload.description.strip() or None
    if payload.assignee is not None:
        item.assignee = payload.assignee.strip() or None
    if payload.due_date is not None:
        item.due_date = payload.due_date.strip() or None
    if payload.status is not None:
        item.status = payload.status.strip()
        item.is_completed = item.status == "done"
    if payload.is_completed is not None:
        item.is_completed = payload.is_completed
        if payload.is_completed:
            item.status = "done"
        elif item.status == "done":
            item.status = "todo"

    db.commit()
    db.refresh(item)
    return _serialize_task(item)


@router.delete("/action-items/{item_id}", status_code=204)
def delete_action_item(item_id: int, db: Session = Depends(get_db)):
    item = db.query(ActionItem).filter(ActionItem.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Action item not found")
    db.delete(item)
    db.commit()
    return None
