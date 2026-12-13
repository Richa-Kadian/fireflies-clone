import json
from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload

from ..database import get_db
from ..models import ChatConversation, ChatMessage, DailyBriefConfig, DemoBot, Meeting, utc_now
from ..schemas import (
    ChatConversationOut,
    ChatConversationSummaryOut,
    ChatCreateRequest,
    ChatMessageCreateRequest,
    ChatMessageOut,
    DailyBriefConfigOut,
    DailyBriefConfigUpdate,
    DemoBotCreate,
    DemoBotOut,
)
from ..services.askfred import answer_workspace_question, generate_chat_title

router = APIRouter(tags=["chats-and-brief"])


def _serialize_message(msg: ChatMessage) -> ChatMessageOut:
    citations = []
    if msg.citations_json:
        try:
            citations = json.loads(msg.citations_json)
        except Exception:
            citations = []
    return ChatMessageOut(
        id=msg.id,
        conversation_id=msg.conversation_id,
        role=msg.role,
        content=msg.content,
        citations=citations,
        meeting_id=msg.meeting_id,
        meeting_title=msg.meeting_title,
        created_at=msg.created_at,
    )


def _serialize_conversation(conv: ChatConversation) -> ChatConversationOut:
    return ChatConversationOut(
        id=conv.id,
        title=conv.title,
        meeting_id=conv.meeting_id,
        created_at=conv.created_at,
        updated_at=conv.updated_at,
        messages=[_serialize_message(m) for m in conv.messages],
    )


def _load_meetings_for_qa(db: Session) -> List[Meeting]:
    return (
        db.query(Meeting)
        .options(
            joinedload(Meeting.participants),
            joinedload(Meeting.transcript_segments),
            joinedload(Meeting.action_items),
            joinedload(Meeting.topics),
        )
        .order_by(Meeting.date.desc(), Meeting.id.desc())
        .all()
    )


@router.get("/api/chats", response_model=List[ChatConversationSummaryOut])
def list_chats(db: Session = Depends(get_db)):
    return (
        db.query(ChatConversation)
        .order_by(ChatConversation.updated_at.desc(), ChatConversation.id.desc())
        .all()
    )


@router.post("/api/chats", response_model=ChatConversationOut, status_code=201)
def create_chat(payload: ChatCreateRequest, db: Session = Depends(get_db)):
    question = payload.question.strip()
    if not question:
        raise HTTPException(status_code=400, detail="Question cannot be empty.")

    meetings = _load_meetings_for_qa(db)
    res = answer_workspace_question(
        meetings,
        question,
        context_meeting_id=payload.meeting_id,
    )
    matched_meeting = (
        next((m for m in meetings if m.id == res.get("meeting_id")), None)
        if res.get("meeting_id")
        else None
    )

    conv = ChatConversation(
        title=generate_chat_title(question, matched_meeting),
        meeting_id=res.get("meeting_id"),
    )
    db.add(conv)
    db.flush()

    user_msg = ChatMessage(
        conversation_id=conv.id,
        role="user",
        content=question,
    )
    assistant_msg = ChatMessage(
        conversation_id=conv.id,
        role="assistant",
        content=res["answer"],
        citations_json=json.dumps(res.get("citations", [])),
        meeting_id=res.get("meeting_id"),
        meeting_title=res.get("meeting_title"),
    )
    db.add(user_msg)
    db.add(assistant_msg)
    db.commit()
    db.refresh(conv)
    return _serialize_conversation(conv)


@router.get("/api/chats/{chat_id}", response_model=ChatConversationOut)
def get_chat(chat_id: int, db: Session = Depends(get_db)):
    conv = (
        db.query(ChatConversation)
        .options(joinedload(ChatConversation.messages))
        .filter(ChatConversation.id == chat_id)
        .first()
    )
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")
    return _serialize_conversation(conv)


@router.post("/api/chats/{chat_id}/messages", response_model=ChatConversationOut)
def append_chat_message(
    chat_id: int,
    payload: ChatMessageCreateRequest,
    db: Session = Depends(get_db),
):
    conv = (
        db.query(ChatConversation)
        .options(joinedload(ChatConversation.messages))
        .filter(ChatConversation.id == chat_id)
        .first()
    )
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")

    question = payload.question.strip()
    if not question:
        raise HTTPException(status_code=400, detail="Question cannot be empty.")

    meetings = _load_meetings_for_qa(db)
    res = answer_workspace_question(
        meetings,
        question,
        context_meeting_id=payload.meeting_id or conv.meeting_id,
    )

    if res.get("meeting_id"):
        conv.meeting_id = res["meeting_id"]
    conv.updated_at = utc_now()

    user_msg = ChatMessage(
        conversation_id=conv.id,
        role="user",
        content=question,
    )
    assistant_msg = ChatMessage(
        conversation_id=conv.id,
        role="assistant",
        content=res["answer"],
        citations_json=json.dumps(res.get("citations", [])),
        meeting_id=res.get("meeting_id"),
        meeting_title=res.get("meeting_title"),
    )
    db.add(user_msg)
    db.add(assistant_msg)
    db.commit()
    db.refresh(conv)
    return _serialize_conversation(conv)


@router.delete("/api/chats/{chat_id}", status_code=204)
def delete_chat(chat_id: int, db: Session = Depends(get_db)):
    conv = db.query(ChatConversation).filter(ChatConversation.id == chat_id).first()
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")
    db.delete(conv)
    db.commit()
    return None


def _get_or_create_brief_config(db: Session) -> DailyBriefConfig:
    cfg = db.query(DailyBriefConfig).first()
    if not cfg:
        cfg = DailyBriefConfig()
        db.add(cfg)
        db.commit()
        db.refresh(cfg)
    return cfg


@router.get("/api/daily-brief/config", response_model=DailyBriefConfigOut)
def get_daily_brief_config(db: Session = Depends(get_db)):
    return _get_or_create_brief_config(db)


@router.put("/api/daily-brief/config", response_model=DailyBriefConfigOut)
def update_daily_brief_config(
    payload: DailyBriefConfigUpdate,
    db: Session = Depends(get_db),
):
    cfg = _get_or_create_brief_config(db)
    for field in (
        "enabled",
        "trigger_mode",
        "frequency",
        "schedule_time",
        "scope",
        "send_to_email",
        "send_to_slack",
    ):
        val = getattr(payload, field)
        if val is not None:
            setattr(cfg, field, val)
    db.commit()
    db.refresh(cfg)
    return cfg


@router.get("/api/bots", response_model=List[DemoBotOut])
def list_demo_bots(db: Session = Depends(get_db)):
    return db.query(DemoBot).order_by(DemoBot.created_at.desc(), DemoBot.id.desc()).all()


@router.post("/api/bots", response_model=DemoBotOut, status_code=201)
def create_demo_bot(payload: DemoBotCreate, db: Session = Depends(get_db)):
    name = payload.name.strip()
    prompt = payload.prompt.strip()
    if not name or not prompt:
        raise HTTPException(status_code=400, detail="Bot name and prompt are required.")
    bot = DemoBot(name=name, role=payload.role.strip() or "Account Executive", prompt=prompt)
    db.add(bot)
    db.commit()
    db.refresh(bot)
    return bot


@router.delete("/api/bots/{bot_id}", status_code=204)
def delete_demo_bot(bot_id: int, db: Session = Depends(get_db)):
    bot = db.query(DemoBot).filter(DemoBot.id == bot_id).first()
    if not bot:
        raise HTTPException(status_code=404, detail="Bot not found")
    db.delete(bot)
    db.commit()
    return None
