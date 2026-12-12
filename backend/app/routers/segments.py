from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload
from ..database import get_db
from ..models import SegmentComment, TranscriptSegment
from ..schemas import (
    SegmentCommentCreate,
    SegmentCommentOut,
    TranscriptSegmentOut,
    TranscriptSegmentUpdate,
)

router = APIRouter(prefix="/api/segments", tags=["segments"])


@router.patch("/{segment_id}", response_model=TranscriptSegmentOut)
def update_segment(segment_id: int, payload: TranscriptSegmentUpdate, db: Session = Depends(get_db)):
    seg = (
        db.query(TranscriptSegment)
        .options(joinedload(TranscriptSegment.comments))
        .filter(TranscriptSegment.id == segment_id)
        .first()
    )
    if not seg:
        raise HTTPException(status_code=404, detail="Transcript segment not found")

    if payload.speaker_name is not None:
        seg.speaker_name = payload.speaker_name.strip()
    if payload.text is not None:
        seg.text = payload.text.strip()
    if payload.is_highlighted is not None:
        seg.is_highlighted = payload.is_highlighted

    db.commit()
    db.refresh(seg)
    return seg


@router.post("/{segment_id}/comments", response_model=SegmentCommentOut, status_code=201)
def add_segment_comment(
    segment_id: int, payload: SegmentCommentCreate, db: Session = Depends(get_db)
):
    seg = db.query(TranscriptSegment).filter(TranscriptSegment.id == segment_id).first()
    if not seg:
        raise HTTPException(status_code=404, detail="Transcript segment not found")

    comment = SegmentComment(
        segment_id=segment_id,
        author_name=payload.author_name or "Richa Kadian",
        content=payload.content.strip(),
        is_soundbite=payload.is_soundbite,
        soundbite_title=payload.soundbite_title.strip() if payload.soundbite_title else None,
    )
    db.add(comment)
    db.commit()
    db.refresh(comment)
    return comment


@router.delete("/comments/{comment_id}", status_code=204)
def delete_segment_comment(comment_id: int, db: Session = Depends(get_db)):
    comment = db.query(SegmentComment).filter(SegmentComment.id == comment_id).first()
    if not comment:
        raise HTTPException(status_code=404, detail="Comment not found")
    db.delete(comment)
    db.commit()
    return None
