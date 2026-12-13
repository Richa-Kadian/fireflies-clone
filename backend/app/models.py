from datetime import datetime, timezone
from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
)
from sqlalchemy.orm import relationship
from .database import Base


def utc_now():
    return datetime.now(timezone.utc)


class Meeting(Base):
    __tablename__ = "meetings"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(255), nullable=False, index=True)
    date = Column(DateTime(timezone=True), nullable=False, default=utc_now, index=True)
    duration_seconds = Column(Integer, nullable=False, default=0)
    platform = Column(String(64), nullable=False, default="Zoom")
    host_name = Column(String(120), nullable=False, default="Alex Rivera")
    summary_overview = Column(Text, nullable=True)
    media_filename = Column(String(255), nullable=True)
    media_type = Column(String(120), nullable=True)
    media_path = Column(String(500), nullable=True)
    processing_status = Column(String(40), nullable=False, default="completed")
    processing_error = Column(Text, nullable=True)
    language = Column(String(80), nullable=False, default="English (Global)")
    capture_source = Column(String(60), nullable=False, default="seeded")
    created_at = Column(DateTime(timezone=True), nullable=False, default=utc_now)
    updated_at = Column(DateTime(timezone=True), nullable=False, default=utc_now, onupdate=utc_now)

    participants = relationship(
        "Participant",
        back_populates="meeting",
        cascade="all, delete-orphan",
        order_by="Participant.id",
    )
    transcript_segments = relationship(
        "TranscriptSegment",
        back_populates="meeting",
        cascade="all, delete-orphan",
        order_by="TranscriptSegment.order_index",
    )
    action_items = relationship(
        "ActionItem",
        back_populates="meeting",
        cascade="all, delete-orphan",
        order_by="ActionItem.id",
    )
    topics = relationship(
        "MeetingTopic",
        back_populates="meeting",
        cascade="all, delete-orphan",
        order_by="MeetingTopic.order_index",
    )
    tags = relationship(
        "MeetingTag",
        back_populates="meeting",
        cascade="all, delete-orphan",
        order_by="MeetingTag.id",
    )


class Participant(Base):
    __tablename__ = "participants"

    id = Column(Integer, primary_key=True, index=True)
    meeting_id = Column(Integer, ForeignKey("meetings.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(String(120), nullable=False)
    email = Column(String(180), nullable=True)
    role = Column(String(64), nullable=True, default="Participant")
    avatar_color = Column(String(20), nullable=False, default="#6D28D9")

    meeting = relationship("Meeting", back_populates="participants")


class TranscriptSegment(Base):
    __tablename__ = "transcript_segments"

    id = Column(Integer, primary_key=True, index=True)
    meeting_id = Column(Integer, ForeignKey("meetings.id", ondelete="CASCADE"), nullable=False, index=True)
    speaker_name = Column(String(120), nullable=False)
    start_time = Column(Float, nullable=False, default=0.0)
    end_time = Column(Float, nullable=True)
    text = Column(Text, nullable=False)
    is_highlighted = Column(Boolean, nullable=False, default=False)
    sentiment = Column(String(32), nullable=True, default="neutral")
    order_index = Column(Integer, nullable=False, default=0)

    meeting = relationship("Meeting", back_populates="transcript_segments")
    comments = relationship(
        "SegmentComment",
        back_populates="segment",
        cascade="all, delete-orphan",
        order_by="SegmentComment.created_at",
    )


class ActionItem(Base):
    __tablename__ = "action_items"

    id = Column(Integer, primary_key=True, index=True)
    meeting_id = Column(Integer, ForeignKey("meetings.id", ondelete="CASCADE"), nullable=True, index=True)
    text = Column(Text, nullable=False)
    description = Column(Text, nullable=True)
    status = Column(String(32), nullable=False, default="todo")
    assignee = Column(String(120), nullable=True)
    due_date = Column(String(64), nullable=True)
    is_completed = Column(Boolean, nullable=False, default=False)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utc_now)

    meeting = relationship("Meeting", back_populates="action_items")


class MeetingTopic(Base):
    __tablename__ = "meeting_topics"

    id = Column(Integer, primary_key=True, index=True)
    meeting_id = Column(Integer, ForeignKey("meetings.id", ondelete="CASCADE"), nullable=False, index=True)
    title = Column(String(200), nullable=False)
    summary = Column(Text, nullable=True)
    timestamp_seconds = Column(Float, nullable=False, default=0.0)
    order_index = Column(Integer, nullable=False, default=0)

    meeting = relationship("Meeting", back_populates="topics")


class MeetingTag(Base):
    __tablename__ = "meeting_tags"

    id = Column(Integer, primary_key=True, index=True)
    meeting_id = Column(Integer, ForeignKey("meetings.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(String(80), nullable=False)
    kind = Column(String(32), nullable=False, default="tag")  # tag | keyword | channel

    meeting = relationship("Meeting", back_populates="tags")


class SegmentComment(Base):
    __tablename__ = "segment_comments"

    id = Column(Integer, primary_key=True, index=True)
    segment_id = Column(Integer, ForeignKey("transcript_segments.id", ondelete="CASCADE"), nullable=False, index=True)
    author_name = Column(String(120), nullable=False, default="Richa Kadian")
    content = Column(Text, nullable=False)
    is_soundbite = Column(Boolean, nullable=False, default=False)
    soundbite_title = Column(String(160), nullable=True)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utc_now)

    segment = relationship("TranscriptSegment", back_populates="comments")


class Feedback(Base):
    __tablename__ = "feedback"

    id = Column(Integer, primary_key=True, index=True)
    rating = Column(Integer, nullable=False)
    comment = Column(Text, nullable=True)
    author_name = Column(String(120), nullable=False, default="Richa Kadian")
    created_at = Column(DateTime(timezone=True), nullable=False, default=utc_now)


class ScheduledMeeting(Base):
    __tablename__ = "scheduled_meetings"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(255), nullable=False)
    scheduled_at = Column(DateTime(timezone=True), nullable=False, index=True)
    duration_minutes = Column(Integer, nullable=False, default=30)
    meeting_link = Column(String(512), nullable=True)
    participants_text = Column(Text, nullable=True)
    talking_points = Column(Text, nullable=True)
    status = Column(String(40), nullable=False, default="upcoming")
    created_at = Column(DateTime(timezone=True), nullable=False, default=utc_now)


class ChatConversation(Base):
    __tablename__ = "chat_conversations"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(200), nullable=False)
    meeting_id = Column(Integer, ForeignKey("meetings.id", ondelete="SET NULL"), nullable=True, index=True)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utc_now)
    updated_at = Column(DateTime(timezone=True), nullable=False, default=utc_now, onupdate=utc_now)

    messages = relationship(
        "ChatMessage",
        back_populates="conversation",
        cascade="all, delete-orphan",
        order_by="ChatMessage.id",
    )


class ChatMessage(Base):
    __tablename__ = "chat_messages"

    id = Column(Integer, primary_key=True, index=True)
    conversation_id = Column(
        Integer,
        ForeignKey("chat_conversations.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    role = Column(String(24), nullable=False)  # user | assistant
    content = Column(Text, nullable=False)
    citations_json = Column(Text, nullable=True)
    meeting_id = Column(Integer, nullable=True)
    meeting_title = Column(String(255), nullable=True)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utc_now)

    conversation = relationship("ChatConversation", back_populates="messages")


class DailyBriefConfig(Base):
    __tablename__ = "daily_brief_config"

    id = Column(Integer, primary_key=True, index=True)
    enabled = Column(Boolean, nullable=False, default=True)
    trigger_mode = Column(String(64), nullable=False, default="On schedule")
    frequency = Column(String(32), nullable=False, default="Daily")
    schedule_time = Column(String(16), nullable=False, default="08:00 AM")
    scope = Column(String(64), nullable=False, default="My meetings")
    send_to_email = Column(Boolean, nullable=False, default=False)
    send_to_slack = Column(Boolean, nullable=False, default=False)
    updated_at = Column(DateTime(timezone=True), nullable=False, default=utc_now, onupdate=utc_now)


class DemoBot(Base):
    __tablename__ = "demo_bots"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(160), nullable=False)
    role = Column(String(80), nullable=False, default="Account Executive")
    prompt = Column(Text, nullable=False)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utc_now)
