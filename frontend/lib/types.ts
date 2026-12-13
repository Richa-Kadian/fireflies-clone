export interface Participant {
  id: number;
  name: string;
  email?: string | null;
  role?: string | null;
  avatar_color: string;
}

export interface MeetingTag {
  id: number;
  name: string;
  kind: "tag" | "keyword" | "channel" | string;
}

export interface SegmentComment {
  id: number;
  segment_id: number;
  author_name: string;
  content: string;
  is_soundbite: boolean;
  soundbite_title?: string | null;
  created_at: string;
}

export interface TranscriptSegment {
  id: number;
  meeting_id: number;
  speaker_name: string;
  start_time: number;
  end_time?: number | null;
  text: string;
  is_highlighted: boolean;
  sentiment?: string | null;
  order_index: number;
  comments: SegmentComment[];
}

export interface ActionItem {
  id: number;
  meeting_id?: number | null;
  meeting_title?: string | null;
  text: string;
  description?: string | null;
  status?: "todo" | "in_progress" | "done" | string;
  assignee?: string | null;
  due_date?: string | null;
  is_completed: boolean;
  created_at: string;
}

export interface MeetingTopic {
  id: number;
  meeting_id: number;
  title: string;
  summary?: string | null;
  timestamp_seconds: number;
  order_index: number;
}

export interface MeetingListItem {
  id: number;
  title: string;
  date: string;
  duration_seconds: number;
  platform: string;
  host_name: string;
  summary_overview?: string | null;
  media_filename?: string | null;
  media_type?: string | null;
  media_path?: string | null;
  processing_status?: string;
  processing_error?: string | null;
  language?: string;
  capture_source?: string;
  participants: Participant[];
  tags: MeetingTag[];
  action_items_count: number;
  completed_action_items_count: number;
  segments_count: number;
}

export interface MeetingDetail {
  id: number;
  title: string;
  date: string;
  duration_seconds: number;
  platform: string;
  host_name: string;
  summary_overview?: string | null;
  media_filename?: string | null;
  media_type?: string | null;
  media_path?: string | null;
  processing_status?: string;
  processing_error?: string | null;
  language?: string;
  capture_source?: string;
  created_at: string;
  updated_at: string;
  participants: Participant[];
  transcript_segments: TranscriptSegment[];
  action_items: ActionItem[];
  topics: MeetingTopic[];
  tags: MeetingTag[];
}

export interface GlobalSearchHit {
  meeting_id: number;
  meeting_title: string;
  meeting_date: string;
  segment_id: number;
  speaker_name: string;
  start_time: number;
  text: string;
}

export interface AskFredCitation {
  segment_id: number;
  speaker: string;
  timestamp: string;
  start_time: number;
}

export interface AskFredResponse {
  answer: string;
  citations: AskFredCitation[];
}

export interface ScheduledMeeting {
  id: number;
  title: string;
  scheduled_at: string;
  duration_minutes: number;
  meeting_link?: string | null;
  participants_text?: string | null;
  talking_points?: string | null;
  status: string;
  created_at: string;
}

export interface ChatCitation {
  meeting_id?: number;
  meeting_title?: string;
  segment_id: number;
  speaker: string;
  timestamp: string;
  start_time: number;
}

export interface ChatMessage {
  id: number;
  conversation_id: number;
  role: "user" | "assistant" | string;
  content: string;
  citations: ChatCitation[];
  meeting_id?: number | null;
  meeting_title?: string | null;
  created_at: string;
}

export interface ChatConversationSummary {
  id: number;
  title: string;
  meeting_id?: number | null;
  created_at: string;
  updated_at: string;
}

export interface ChatConversation extends ChatConversationSummary {
  messages: ChatMessage[];
}

export interface DailyBriefConfig {
  id: number;
  enabled: boolean;
  trigger_mode: string;
  frequency: string;
  schedule_time: string;
  scope: string;
  send_to_email: boolean;
  send_to_slack: boolean;
  updated_at: string;
}

export interface DemoBot {
  id: number;
  name: string;
  role: string;
  prompt: string;
  created_at: string;
}
