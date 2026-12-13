from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, ConfigDict, Field


class ParticipantBase(BaseModel):
    name: str
    email: Optional[str] = None
    role: Optional[str] = "Participant"
    avatar_color: Optional[str] = "#6D28D9"


class ParticipantOut(ParticipantBase):
    id: int

    model_config = ConfigDict(from_attributes=True)


class SegmentCommentCreate(BaseModel):
    author_name: Optional[str] = "Richa Kadian"
    content: str
    is_soundbite: bool = False
    soundbite_title: Optional[str] = None


class SegmentCommentOut(BaseModel):
    id: int
    segment_id: int
    author_name: str
    content: str
    is_soundbite: bool
    soundbite_title: Optional[str] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class TranscriptSegmentCreate(BaseModel):
    speaker_name: str = Field(..., min_length=1, max_length=120)
    start_time: float = Field(0.0, ge=0.0)
    end_time: Optional[float] = Field(None, ge=0.0)
    text: str = Field(..., min_length=1)
    is_highlighted: bool = False
    sentiment: Optional[str] = "neutral"


class TranscriptSegmentUpdate(BaseModel):
    speaker_name: Optional[str] = None
    text: Optional[str] = None
    is_highlighted: Optional[bool] = None


class TranscriptSegmentOut(BaseModel):
    id: int
    meeting_id: int
    speaker_name: str
    start_time: float
    end_time: Optional[float] = None
    text: str
    is_highlighted: bool
    sentiment: Optional[str] = "neutral"
    order_index: int
    comments: List[SegmentCommentOut] = []

    model_config = ConfigDict(from_attributes=True)


class ActionItemCreate(BaseModel):
    text: str = Field(..., min_length=1)
    description: Optional[str] = None
    status: Optional[str] = "todo"
    assignee: Optional[str] = None
    due_date: Optional[str] = None
    is_completed: bool = False
    meeting_id: Optional[int] = None


class ActionItemUpdate(BaseModel):
    text: Optional[str] = None
    description: Optional[str] = None
    status: Optional[str] = None
    assignee: Optional[str] = None
    due_date: Optional[str] = None
    is_completed: Optional[bool] = None


class ActionItemOut(BaseModel):
    id: int
    meeting_id: Optional[int] = None
    meeting_title: Optional[str] = None
    text: str
    description: Optional[str] = None
    status: str = "todo"
    assignee: Optional[str] = None
    due_date: Optional[str] = None
    is_completed: bool
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class MeetingTopicCreate(BaseModel):
    title: str
    summary: Optional[str] = None
    timestamp_seconds: float = 0.0


class MeetingTopicOut(BaseModel):
    id: int
    meeting_id: int
    title: str
    summary: Optional[str] = None
    timestamp_seconds: float
    order_index: int

    model_config = ConfigDict(from_attributes=True)


class MeetingTagOut(BaseModel):
    id: int
    name: str
    kind: str

    model_config = ConfigDict(from_attributes=True)


class MeetingCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=255)
    date: Optional[datetime] = None
    duration_seconds: Optional[int] = Field(None, ge=0)
    platform: Optional[str] = "Zoom"
    host_name: Optional[str] = "Alex Rivera"
    language: Optional[str] = "English (Global)"
    capture_source: Optional[str] = "manual"
    participants: List[str] = []
    tags: List[str] = []
    raw_transcript: Optional[str] = None
    segments: Optional[List[TranscriptSegmentCreate]] = None
    summary_overview: Optional[str] = None


class MeetingUpdate(BaseModel):
    title: Optional[str] = None
    date: Optional[datetime] = None
    platform: Optional[str] = None
    host_name: Optional[str] = None
    summary_overview: Optional[str] = None
    participants: Optional[List[str]] = None
    tags: Optional[List[str]] = None


class MeetingListItem(BaseModel):
    id: int
    title: str
    date: datetime
    duration_seconds: int
    platform: str
    host_name: str
    summary_overview: Optional[str] = None
    media_filename: Optional[str] = None
    media_type: Optional[str] = None
    media_path: Optional[str] = None
    processing_status: str = "completed"
    processing_error: Optional[str] = None
    language: str = "English (Global)"
    capture_source: str = "seeded"
    participants: List[ParticipantOut] = []
    tags: List[MeetingTagOut] = []
    action_items_count: int = 0
    completed_action_items_count: int = 0
    segments_count: int = 0

    model_config = ConfigDict(from_attributes=True)


class MeetingDetailOut(BaseModel):
    id: int
    title: str
    date: datetime
    duration_seconds: int
    platform: str
    host_name: str
    summary_overview: Optional[str] = None
    media_filename: Optional[str] = None
    media_type: Optional[str] = None
    media_path: Optional[str] = None
    processing_status: str = "completed"
    processing_error: Optional[str] = None
    language: str = "English (Global)"
    capture_source: str = "seeded"
    created_at: datetime
    updated_at: datetime
    participants: List[ParticipantOut] = []
    transcript_segments: List[TranscriptSegmentOut] = []
    action_items: List[ActionItemOut] = []
    topics: List[MeetingTopicOut] = []
    tags: List[MeetingTagOut] = []

    model_config = ConfigDict(from_attributes=True)


class GlobalSearchHit(BaseModel):
    meeting_id: int
    meeting_title: str
    meeting_date: datetime
    segment_id: int
    speaker_name: str
    start_time: float
    text: str


class AskFredRequest(BaseModel):
    question: str = Field(..., min_length=1)


class AskFredResponse(BaseModel):
    answer: str
    citations: List[dict] = []


class FeedbackCreate(BaseModel):
    rating: int = Field(..., ge=1, le=5)
    comment: Optional[str] = None
    author_name: Optional[str] = "Richa Kadian"


class FeedbackOut(BaseModel):
    id: int
    rating: int
    comment: Optional[str] = None
    author_name: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ScheduledMeetingCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=255)
    scheduled_at: datetime
    duration_minutes: int = Field(default=30, ge=5, le=480)
    meeting_link: Optional[str] = Field(default=None, max_length=512)
    participants_text: Optional[str] = None


class ScheduledMeetingUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=255)
    scheduled_at: Optional[datetime] = None
    duration_minutes: Optional[int] = Field(default=None, ge=5, le=480)
    meeting_link: Optional[str] = Field(default=None, max_length=512)
    participants_text: Optional[str] = None
    talking_points: Optional[str] = None
    status: Optional[str] = Field(default=None, max_length=40)


class ScheduledMeetingOut(BaseModel):
    id: int
    title: str
    scheduled_at: datetime
    duration_minutes: int
    meeting_link: Optional[str] = None
    participants_text: Optional[str] = None
    talking_points: Optional[str] = None
    status: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ChatMessageOut(BaseModel):
    id: int
    conversation_id: int
    role: str
    content: str
    citations: List[dict] = []
    meeting_id: Optional[int] = None
    meeting_title: Optional[str] = None
    created_at: datetime


class ChatConversationSummaryOut(BaseModel):
    id: int
    title: str
    meeting_id: Optional[int] = None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ChatConversationOut(ChatConversationSummaryOut):
    messages: List[ChatMessageOut] = []


class ChatCreateRequest(BaseModel):
    question: str = Field(..., min_length=1)
    meeting_id: Optional[int] = None


class ChatMessageCreateRequest(BaseModel):
    question: str = Field(..., min_length=1)
    meeting_id: Optional[int] = None


class DailyBriefConfigUpdate(BaseModel):
    enabled: Optional[bool] = None
    trigger_mode: Optional[str] = None
    frequency: Optional[str] = None
    schedule_time: Optional[str] = None
    scope: Optional[str] = None
    send_to_email: Optional[bool] = None
    send_to_slack: Optional[bool] = None


class DailyBriefConfigOut(BaseModel):
    id: int
    enabled: bool
    trigger_mode: str
    frequency: str
    schedule_time: str
    scope: str
    send_to_email: bool
    send_to_slack: bool
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class DemoBotCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=160)
    role: str = Field(default="Account Executive", max_length=80)
    prompt: str = Field(..., min_length=1)


class DemoBotOut(BaseModel):
    id: int
    name: str
    role: str
    prompt: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
