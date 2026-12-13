from datetime import datetime, timezone
import os
from typing import List, Optional
import uuid
from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile
from fastapi.responses import FileResponse, PlainTextResponse
from sqlalchemy import or_
from sqlalchemy.orm import Session, joinedload

from ..database import get_db
from ..models import (
    ActionItem,
    Meeting,
    MeetingTag,
    MeetingTopic,
    Participant,
    TranscriptSegment,
)
from ..schemas import (
    AskFredRequest,
    AskFredResponse,
    GlobalSearchHit,
    MeetingCreate,
    MeetingDetailOut,
    MeetingListItem,
    MeetingUpdate,
)
from ..services.askfred import answer_meeting_question, format_ts
from ..services.transcript_parser import (
    AVATAR_COLORS,
    generate_ai_insights,
    parse_raw_transcript,
    task_dedup_key,
)
from ..services.transcription import transcribe_media_file

router = APIRouter(prefix="/api/meetings", tags=["meetings"])

MEDIA_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "media"))
os.makedirs(MEDIA_DIR, exist_ok=True)
ALLOWED_MEDIA_EXTENSIONS = {".mp3", ".wav", ".m4a", ".webm", ".mp4", ".ogg"}
MAX_MEDIA_BYTES = 50 * 1024 * 1024  # 50 MB


def _to_list_item(m: Meeting) -> MeetingListItem:
    completed = sum(1 for a in m.action_items if a.is_completed)
    return MeetingListItem(
        id=m.id,
        title=m.title,
        date=m.date,
        duration_seconds=m.duration_seconds,
        platform=m.platform,
        host_name=m.host_name,
        summary_overview=m.summary_overview,
        media_filename=m.media_filename,
        media_type=m.media_type,
        media_path=m.media_path,
        processing_status=m.processing_status or "completed",
        processing_error=m.processing_error,
        language=m.language or "English (Global)",
        capture_source=m.capture_source or "seeded",
        participants=m.participants,
        tags=m.tags,
        action_items_count=len(m.action_items),
        completed_action_items_count=completed,
        segments_count=len(m.transcript_segments),
    )


def _create_meeting_record(
    db: Session,
    title: str,
    date: Optional[datetime],
    duration_seconds: Optional[int],
    platform: str,
    host_name: str,
    participants: List[str],
    tags: List[str],
    parsed_segments: List[dict],
    summary_overview: Optional[str] = None,
) -> Meeting:
    overview, ai_actions, ai_topics, ai_keywords = generate_ai_insights(
        title, parsed_segments, meeting_date=date or datetime.now(timezone.utc)
    )

    if duration_seconds is None:
        if parsed_segments:
            last_seg = parsed_segments[-1]
            duration_seconds = int(last_seg.get("end_time") or (last_seg["start_time"] + 15))
        else:
            duration_seconds = 180

    meeting = Meeting(
        title=title.strip(),
        date=date or datetime.now(timezone.utc),
        duration_seconds=max(duration_seconds, 10),
        platform=platform or "Zoom",
        host_name=host_name or "Richa Kadian",
        summary_overview=summary_overview.strip() if summary_overview and summary_overview.strip() else overview,
    )
    db.add(meeting)
    db.flush()

    # Merge explicit participants with speakers discovered in the transcript
    all_names = list(dict.fromkeys([p.strip() for p in participants if p.strip()] + [s["speaker_name"] for s in parsed_segments]))
    if not all_names:
        all_names = [meeting.host_name]

    for idx, name in enumerate(all_names):
        db.add(
            Participant(
                meeting_id=meeting.id,
                name=name,
                role="Host" if idx == 0 else "Participant",
                avatar_color=AVATAR_COLORS[idx % len(AVATAR_COLORS)],
            )
        )

    for tag_name in dict.fromkeys(t.strip() for t in tags if t.strip()):
        db.add(MeetingTag(meeting_id=meeting.id, name=tag_name, kind="tag"))

    for kw in ai_keywords:
        db.add(MeetingTag(meeting_id=meeting.id, name=kw, kind="keyword"))

    for idx, topic in enumerate(ai_topics):
        db.add(
            MeetingTopic(
                meeting_id=meeting.id,
                title=topic["title"],
                summary=topic["summary"],
                timestamp_seconds=topic["timestamp_seconds"],
                order_index=idx,
            )
        )

    for act in ai_actions:
        db.add(
            ActionItem(
                meeting_id=meeting.id,
                text=act["text"],
                assignee=act["assignee"],
                due_date=act["due_date"],
                is_completed=act["is_completed"],
            )
        )

    for idx, seg in enumerate(parsed_segments):
        db.add(
            TranscriptSegment(
                meeting_id=meeting.id,
                speaker_name=seg["speaker_name"],
                start_time=float(seg["start_time"]),
                end_time=float(seg["end_time"]) if seg.get("end_time") is not None else None,
                text=seg["text"],
                order_index=idx,
                is_highlighted=bool(seg.get("is_highlighted", False)),
                sentiment=seg.get("sentiment", "neutral"),
            )
        )

    db.commit()
    db.refresh(meeting)
    return meeting


@router.get("", response_model=List[MeetingListItem])
def list_meetings(
    search: Optional[str] = Query(None, description="Search by title, participant, or transcript text"),
    participant: Optional[str] = Query(None, description="Filter by participant name"),
    tag: Optional[str] = Query(None, description="Filter by tag/channel/keyword"),
    date_from: Optional[str] = Query(None, description="Filter meetings on/after YYYY-MM-DD"),
    date_to: Optional[str] = Query(None, description="Filter meetings on/before YYYY-MM-DD"),
    sort: str = Query("newest", pattern="^(newest|oldest|duration_desc)$"),
    db: Session = Depends(get_db),
):
    query = db.query(Meeting).options(
        joinedload(Meeting.participants),
        joinedload(Meeting.tags),
        joinedload(Meeting.action_items),
        joinedload(Meeting.transcript_segments),
    )

    if search and search.strip():
        term = f"%{search.strip()}%"
        query = query.filter(
            or_(
                Meeting.title.ilike(term),
                Meeting.summary_overview.ilike(term),
                Meeting.participants.any(Participant.name.ilike(term)),
                Meeting.transcript_segments.any(TranscriptSegment.text.ilike(term)),
            )
        )

    if participant and participant.strip():
        query = query.filter(Meeting.participants.any(Participant.name.ilike(f"%{participant.strip()}%")))

    if tag and tag.strip():
        query = query.filter(Meeting.tags.any(MeetingTag.name.ilike(f"%{tag.strip()}%")))

    if date_from:
        try:
            dt_from = datetime.fromisoformat(date_from)
            query = query.filter(Meeting.date >= dt_from)
        except ValueError:
            pass

    if date_to:
        try:
            dt_to = datetime.fromisoformat(date_to + "T23:59:59")
            query = query.filter(Meeting.date <= dt_to)
        except ValueError:
            pass

    if sort == "oldest":
        query = query.order_by(Meeting.date.asc())
    elif sort == "duration_desc":
        query = query.order_by(Meeting.duration_seconds.desc())
    else:
        query = query.order_by(Meeting.date.desc())

    meetings = query.all()
    return [_to_list_item(m) for m in meetings]


@router.get("/search/global", response_model=List[GlobalSearchHit])
def global_transcript_search(
    q: str = Query(..., min_length=1),
    db: Session = Depends(get_db),
):
    term = f"%{q.strip()}%"
    segments = (
        db.query(TranscriptSegment)
        .join(Meeting, TranscriptSegment.meeting_id == Meeting.id)
        .filter(
            or_(
                TranscriptSegment.text.ilike(term),
                TranscriptSegment.speaker_name.ilike(term),
                Meeting.title.ilike(term),
            )
        )
        .order_by(Meeting.date.desc(), TranscriptSegment.order_index.asc())
        .limit(40)
        .all()
    )
    return [
        GlobalSearchHit(
            meeting_id=seg.meeting_id,
            meeting_title=seg.meeting.title,
            meeting_date=seg.meeting.date,
            segment_id=seg.id,
            speaker_name=seg.speaker_name,
            start_time=seg.start_time,
            text=seg.text,
        )
        for seg in segments
    ]


@router.get("/{meeting_id}", response_model=MeetingDetailOut)
def get_meeting(meeting_id: int, db: Session = Depends(get_db)):
    meeting = (
        db.query(Meeting)
        .options(
            joinedload(Meeting.participants),
            joinedload(Meeting.transcript_segments).joinedload(TranscriptSegment.comments),
            joinedload(Meeting.action_items),
            joinedload(Meeting.topics),
            joinedload(Meeting.tags),
        )
        .filter(Meeting.id == meeting_id)
        .first()
    )
    if not meeting:
        raise HTTPException(status_code=404, detail="Meeting not found")
    return meeting


@router.post("", response_model=MeetingDetailOut, status_code=201)
def create_meeting(payload: MeetingCreate, db: Session = Depends(get_db)):
    parsed_segments: List[dict] = []
    if payload.segments:
        parsed_segments = [s.model_dump() for s in payload.segments]
    elif payload.raw_transcript:
        parsed_segments = parse_raw_transcript(payload.raw_transcript)

    meeting = _create_meeting_record(
        db=db,
        title=payload.title,
        date=payload.date,
        duration_seconds=payload.duration_seconds,
        platform=payload.platform or "Zoom",
        host_name=payload.host_name or "Richa Kadian",
        participants=payload.participants,
        tags=payload.tags,
        parsed_segments=parsed_segments,
        summary_overview=payload.summary_overview,
    )
    if payload.language:
        meeting.language = payload.language
    if payload.capture_source:
        meeting.capture_source = payload.capture_source
    db.commit()
    return get_meeting(meeting.id, db)


ALLOWED_EXTENSIONS = {".txt", ".vtt", ".json"}
MAX_UPLOAD_BYTES = 5 * 1024 * 1024  # 5 MB


@router.post("/upload", response_model=MeetingDetailOut, status_code=201)
async def upload_meeting_transcript(
    title: str = Form(...),
    platform: str = Form("Uploaded"),
    host_name: str = Form("Richa Kadian"),
    participants: str = Form(""),
    tags: str = Form(""),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
):
    if not title.strip():
        raise HTTPException(status_code=400, detail="Meeting title cannot be empty.")

    filename = (file.filename or "").lower()
    if not any(filename.endswith(ext) for ext in ALLOWED_EXTENSIONS):
        raise HTTPException(
            status_code=400,
            detail="Unsupported file format. Please upload a .txt, .vtt, or .json transcript file.",
        )

    raw_bytes = await file.read()
    if len(raw_bytes) == 0:
        raise HTTPException(status_code=400, detail="Uploaded transcript file is empty.")
    if len(raw_bytes) > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=413, detail="File exceeds 5 MB maximum upload size.")

    try:
        raw_text = raw_bytes.decode("utf-8")
    except UnicodeDecodeError:
        raw_text = raw_bytes.decode("latin-1", errors="ignore")

    parsed_segments = parse_raw_transcript(raw_text, filename=file.filename)
    if not parsed_segments:
        raise HTTPException(status_code=400, detail="Could not parse any transcript lines from the uploaded file.")

    participant_list = [p.strip() for p in participants.split(",") if p.strip()]
    tag_list = [t.strip() for t in tags.split(",") if t.strip()]

    meeting = _create_meeting_record(
        db=db,
        title=title,
        date=datetime.now(timezone.utc),
        duration_seconds=None,
        platform=platform,
        host_name=host_name,
        participants=participant_list,
        tags=tag_list,
        parsed_segments=parsed_segments,
    )
    return get_meeting(meeting.id, db)


@router.patch("/{meeting_id}", response_model=MeetingDetailOut)
def update_meeting(meeting_id: int, payload: MeetingUpdate, db: Session = Depends(get_db)):
    meeting = db.query(Meeting).filter(Meeting.id == meeting_id).first()
    if not meeting:
        raise HTTPException(status_code=404, detail="Meeting not found")

    if payload.title is not None:
        meeting.title = payload.title.strip()
    if payload.date is not None:
        meeting.date = payload.date
    if payload.platform is not None:
        meeting.platform = payload.platform
    if payload.host_name is not None:
        meeting.host_name = payload.host_name
    if payload.summary_overview is not None:
        meeting.summary_overview = payload.summary_overview

    if payload.participants is not None:
        db.query(Participant).filter(Participant.meeting_id == meeting_id).delete()
        for idx, name in enumerate(dict.fromkeys(p.strip() for p in payload.participants if p.strip())):
            db.add(
                Participant(
                    meeting_id=meeting_id,
                    name=name,
                    role="Host" if idx == 0 else "Participant",
                    avatar_color=AVATAR_COLORS[idx % len(AVATAR_COLORS)],
                )
            )

    if payload.tags is not None:
        db.query(MeetingTag).filter(MeetingTag.meeting_id == meeting_id, MeetingTag.kind == "tag").delete()
        for t in dict.fromkeys(tag.strip() for tag in payload.tags if tag.strip()):
            db.add(MeetingTag(meeting_id=meeting_id, name=t, kind="tag"))

    meeting.updated_at = datetime.now(timezone.utc)
    db.commit()
    return get_meeting(meeting_id, db)


@router.delete("/{meeting_id}", status_code=204)
def delete_meeting(meeting_id: int, db: Session = Depends(get_db)):
    meeting = db.query(Meeting).filter(Meeting.id == meeting_id).first()
    if not meeting:
        raise HTTPException(status_code=404, detail="Meeting not found")
    # Safely remove locally stored uploaded/recorded media file if inside MEDIA_DIR
    if meeting.media_path and meeting.media_path.startswith("/api/meetings/") and meeting.media_filename:
        safe_file = os.path.join(MEDIA_DIR, os.path.basename(meeting.media_filename))
        if os.path.exists(safe_file):
            try:
                os.remove(safe_file)
            except OSError:
                pass
    db.delete(meeting)
    db.commit()
    return None


@router.post("/upload-media", response_model=MeetingDetailOut, status_code=201)
async def upload_meeting_media(
    title: str = Form(...),
    platform: str = Form("Local Recording"),
    host_name: str = Form("Richa Kadian"),
    language: str = Form("English (Global)"),
    capture_source: str = Form("media_upload"),
    duration_seconds: int = Form(0),
    participants: str = Form(""),
    tags: str = Form(""),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
):
    if not title.strip():
        raise HTTPException(status_code=400, detail="Meeting title cannot be empty.")

    orig_name = file.filename or "recording.webm"
    ext = os.path.splitext(orig_name.lower())[1]
    if ext not in ALLOWED_MEDIA_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail="Unsupported media format. Supported formats: .mp3, .wav, .m4a, .webm, .mp4, .ogg.",
        )

    raw_bytes = await file.read()
    if len(raw_bytes) == 0:
        raise HTTPException(status_code=400, detail="Uploaded media file is empty.")
    if len(raw_bytes) > MAX_MEDIA_BYTES:
        raise HTTPException(status_code=413, detail="Media file exceeds 50 MB maximum upload size.")

    stored_filename = f"{uuid.uuid4().hex}{ext}"
    stored_path = os.path.join(MEDIA_DIR, stored_filename)
    with open(stored_path, "wb") as f:
        f.write(raw_bytes)

    parsed_segments, _engine, stt_notice = transcribe_media_file(stored_path, language=language)
    participant_list = [p.strip() for p in participants.split(",") if p.strip()]
    tag_list = [t.strip() for t in tags.split(",") if t.strip()]

    meeting = _create_meeting_record(
        db=db,
        title=title,
        date=datetime.now(timezone.utc),
        duration_seconds=max(duration_seconds, 10) if duration_seconds > 0 else None,
        platform=platform,
        host_name=host_name,
        participants=participant_list,
        tags=tag_list,
        parsed_segments=parsed_segments,
    )
    meeting.media_filename = stored_filename
    meeting.media_type = file.content_type or ("video/mp4" if ext == ".mp4" else "audio/webm")
    meeting.media_path = f"/api/meetings/{meeting.id}/media"
    meeting.language = language
    meeting.capture_source = capture_source
    meeting.processing_status = "completed"
    meeting.processing_error = stt_notice
    db.commit()
    return get_meeting(meeting.id, db)


@router.get("/{meeting_id}/media")
def stream_meeting_media(meeting_id: int, db: Session = Depends(get_db)):
    meeting = db.query(Meeting).filter(Meeting.id == meeting_id).first()
    if not meeting or not meeting.media_filename:
        raise HTTPException(status_code=404, detail="Media file not found for this meeting.")
    file_path = os.path.join(MEDIA_DIR, os.path.basename(meeting.media_filename))
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="Stored media file is missing on disk.")
    return FileResponse(
        path=file_path,
        media_type=meeting.media_type or "application/octet-stream",
        filename=meeting.media_filename,
    )


@router.post("/{meeting_id}/transcript", response_model=MeetingDetailOut)
def attach_transcript_to_meeting(
    meeting_id: int,
    raw_transcript: str = Form(...),
    db: Session = Depends(get_db),
):
    meeting = get_meeting(meeting_id, db)
    parsed = parse_raw_transcript(raw_transcript)
    if not parsed:
        raise HTTPException(status_code=400, detail="Could not parse any transcript lines.")
    db.query(TranscriptSegment).filter(TranscriptSegment.meeting_id == meeting_id).delete()
    for idx, seg in enumerate(parsed):
        db.add(
            TranscriptSegment(
                meeting_id=meeting_id,
                speaker_name=seg["speaker_name"],
                start_time=float(seg["start_time"]),
                end_time=float(seg["end_time"]) if seg.get("end_time") is not None else None,
                text=seg["text"],
                order_index=idx,
                is_highlighted=False,
                sentiment="neutral",
            )
        )
    meeting.processing_error = None
    db.commit()
    return regenerate_summary(meeting_id, replace_action_items=True, db=db)


@router.post("/{meeting_id}/ask", response_model=AskFredResponse)
def ask_fred(meeting_id: int, payload: AskFredRequest, db: Session = Depends(get_db)):
    meeting = get_meeting(meeting_id, db)
    result = answer_meeting_question(meeting, payload.question)
    return AskFredResponse(**result)


@router.post("/{meeting_id}/regenerate-summary", response_model=MeetingDetailOut)
def regenerate_summary(
    meeting_id: int,
    replace_action_items: bool = False,
    db: Session = Depends(get_db),
):
    meeting = get_meeting(meeting_id, db)
    seg_dicts = [
        {
            "speaker_name": s.speaker_name,
            "start_time": s.start_time,
            "end_time": s.end_time,
            "text": s.text,
        }
        for s in meeting.transcript_segments
    ]
    overview, ai_actions, ai_topics, ai_keywords = generate_ai_insights(
        meeting.title, seg_dicts, meeting_date=meeting.date
    )
    meeting.summary_overview = overview
    db.query(MeetingTopic).filter(MeetingTopic.meeting_id == meeting_id).delete()
    for idx, topic in enumerate(ai_topics):
        db.add(
            MeetingTopic(
                meeting_id=meeting_id,
                title=topic["title"],
                summary=topic["summary"],
                timestamp_seconds=topic["timestamp_seconds"],
                order_index=idx,
            )
        )
    if replace_action_items:
        # Preserve completed / manually completed items; replace only incomplete auto items
        completed_keys = {
            task_dedup_key(a.text) for a in meeting.action_items if a.is_completed
        }
        db.query(ActionItem).filter(
            ActionItem.meeting_id == meeting_id, ActionItem.is_completed == False
        ).delete()
        for act in ai_actions:
            if task_dedup_key(act["text"]) not in completed_keys:
                db.add(
                    ActionItem(
                        meeting_id=meeting_id,
                        text=act["text"],
                        assignee=act["assignee"],
                        due_date=act["due_date"],
                        is_completed=False,
                    )
                )
    else:
        existing_keys = {task_dedup_key(a.text) for a in meeting.action_items}
        for act in ai_actions:
            if task_dedup_key(act["text"]) not in existing_keys:
                existing_keys.add(task_dedup_key(act["text"]))
                db.add(
                    ActionItem(
                        meeting_id=meeting_id,
                        text=act["text"],
                        assignee=act["assignee"],
                        due_date=act["due_date"],
                        is_completed=False,
                    )
                )
    db.query(MeetingTag).filter(MeetingTag.meeting_id == meeting_id, MeetingTag.kind == "keyword").delete()
    for kw in ai_keywords:
        db.add(MeetingTag(meeting_id=meeting_id, name=kw, kind="keyword"))
    meeting.updated_at = datetime.now(timezone.utc)
    db.commit()
    return get_meeting(meeting_id, db)


@router.get("/{meeting_id}/export")
def export_meeting(
    meeting_id: int,
    format: str = Query("md", pattern="^(md|txt)$"),
    db: Session = Depends(get_db),
):
    meeting = get_meeting(meeting_id, db)
    lines = [
        f"# {meeting.title}" if format == "md" else meeting.title,
        f"Date: {meeting.date.strftime('%Y-%m-%d %H:%M UTC')} | Platform: {meeting.platform}",
        f"Participants: {', '.join(p.name for p in meeting.participants)}",
        "",
        "## AI Summary" if format == "md" else "AI SUMMARY",
        meeting.summary_overview or "No summary available.",
        "",
        "## Action Items" if format == "md" else "ACTION ITEMS",
    ]
    for item in meeting.action_items:
        mark = "[x]" if item.is_completed else "[ ]"
        assignee = f" (@{item.assignee})" if item.assignee else ""
        lines.append(f"- {mark} {item.text}{assignee}")

    lines.extend(["", "## Transcript" if format == "md" else "TRANSCRIPT"])
    for seg in meeting.transcript_segments:
        lines.append(f"[{format_ts(seg.start_time)}] {seg.speaker_name}: {seg.text}")

    content = "\n".join(lines)
    ext = "md" if format == "md" else "txt"
    safe_name = "".join(c if c.isalnum() or c in ("-", "_") else "_" for c in meeting.title)[:50]
    return PlainTextResponse(
        content=content,
        headers={"Content-Disposition": f'attachment; filename="{safe_name}.{ext}"'},
    )
