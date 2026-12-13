import type {
  ActionItem,
  AskFredResponse,
  ChatConversation,
  ChatConversationSummary,
  DailyBriefConfig,
  DemoBot,
  GlobalSearchHit,
  MeetingDetail,
  MeetingListItem,
  ScheduledMeeting,
  SegmentComment,
  TranscriptSegment,
} from "./types";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      ...(options?.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
      ...(options?.headers || {}),
    },
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const err = await res.json();
      message = err.detail || message;
    } catch {
      // ignore json parse failure
    }
    throw new Error(message);
  }

  if (res.status === 204) {
    return undefined as T;
  }

  return res.json();
}

export const api = {
  listMeetings(params?: {
    search?: string;
    participant?: string;
    tag?: string;
    date_from?: string;
    date_to?: string;
    sort?: string;
  }): Promise<MeetingListItem[]> {
    const qs = new URLSearchParams();
    if (params?.search) qs.set("search", params.search);
    if (params?.participant) qs.set("participant", params.participant);
    if (params?.tag) qs.set("tag", params.tag);
    if (params?.date_from) qs.set("date_from", params.date_from);
    if (params?.date_to) qs.set("date_to", params.date_to);
    if (params?.sort) qs.set("sort", params.sort);
    const query = qs.toString();
    return request<MeetingListItem[]>(`/api/meetings${query ? `?${query}` : ""}`);
  },

  getMeeting(id: number): Promise<MeetingDetail> {
    return request<MeetingDetail>(`/api/meetings/${id}`);
  },

  createMeeting(payload: {
    title: string;
    platform?: string;
    host_name?: string;
    language?: string;
    capture_source?: string;
    participants: string[];
    tags: string[];
    raw_transcript?: string;
    summary_overview?: string;
  }): Promise<MeetingDetail> {
    return request<MeetingDetail>("/api/meetings", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  uploadMeetingFile(formData: FormData): Promise<MeetingDetail> {
    return request<MeetingDetail>("/api/meetings/upload", {
      method: "POST",
      body: formData,
    });
  },

  uploadMeetingMedia(formData: FormData): Promise<MeetingDetail> {
    return request<MeetingDetail>("/api/meetings/upload-media", {
      method: "POST",
      body: formData,
    });
  },

  attachTranscript(meetingId: number, rawTranscript: string): Promise<MeetingDetail> {
    const fd = new FormData();
    fd.append("raw_transcript", rawTranscript);
    return request<MeetingDetail>(`/api/meetings/${meetingId}/transcript`, {
      method: "POST",
      body: fd,
    });
  },

  getMediaUrl(mediaPath: string): string {
    if (mediaPath.startsWith("/api/")) {
      return `${API_BASE}${mediaPath}`;
    }
    return mediaPath;
  },

  updateMeeting(
    id: number,
    payload: {
      title?: string;
      platform?: string;
      host_name?: string;
      summary_overview?: string;
      participants?: string[];
      tags?: string[];
    }
  ): Promise<MeetingDetail> {
    return request<MeetingDetail>(`/api/meetings/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },

  deleteMeeting(id: number): Promise<void> {
    return request<void>(`/api/meetings/${id}`, { method: "DELETE" });
  },

  globalSearch(q: string): Promise<GlobalSearchHit[]> {
    return request<GlobalSearchHit[]>(`/api/meetings/search/global?q=${encodeURIComponent(q)}`);
  },

  askFred(meetingId: number, question: string): Promise<AskFredResponse> {
    return request<AskFredResponse>(`/api/meetings/${meetingId}/ask`, {
      method: "POST",
      body: JSON.stringify({ question }),
    });
  },

  regenerateSummary(meetingId: number): Promise<MeetingDetail> {
    return request<MeetingDetail>(`/api/meetings/${meetingId}/regenerate-summary`, {
      method: "POST",
    });
  },

  getExportUrl(meetingId: number, format: "md" | "txt"): string {
    return `${API_BASE}/api/meetings/${meetingId}/export?format=${format}`;
  },

  createActionItem(
    meetingId: number,
    payload: {
      text: string;
      description?: string;
      status?: string;
      assignee?: string;
      due_date?: string;
      is_completed?: boolean;
    }
  ): Promise<ActionItem> {
    return request<ActionItem>(`/api/meetings/${meetingId}/action-items`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  listAllTasks(): Promise<ActionItem[]> {
    return request<ActionItem[]>("/api/tasks");
  },

  createStandaloneTask(payload: {
    text: string;
    description?: string;
    status?: string;
    assignee?: string;
    due_date?: string;
    is_completed?: boolean;
    meeting_id?: number;
  }): Promise<ActionItem> {
    return request<ActionItem>("/api/tasks", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  updateActionItem(
    itemId: number,
    payload: {
      text?: string;
      description?: string;
      status?: string;
      assignee?: string;
      due_date?: string;
      is_completed?: boolean;
    }
  ): Promise<ActionItem> {
    return request<ActionItem>(`/api/action-items/${itemId}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },

  deleteActionItem(itemId: number): Promise<void> {
    return request<void>(`/api/action-items/${itemId}`, { method: "DELETE" });
  },

  updateSegment(
    segmentId: number,
    payload: { speaker_name?: string; text?: string; is_highlighted?: boolean }
  ): Promise<TranscriptSegment> {
    return request<TranscriptSegment>(`/api/segments/${segmentId}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },

  addSegmentComment(
    segmentId: number,
    payload: {
      author_name?: string;
      content: string;
      is_soundbite: boolean;
      soundbite_title?: string;
    }
  ): Promise<SegmentComment> {
    return request<SegmentComment>(`/api/segments/${segmentId}/comments`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  deleteSegmentComment(commentId: number): Promise<void> {
    return request<void>(`/api/segments/comments/${commentId}`, { method: "DELETE" });
  },

  resetDemoData(): Promise<{ status: string; meetings_count: number }> {
    return request<{ status: string; meetings_count: number }>("/api/admin/reset-demo", {
      method: "POST",
    });
  },

  submitFeedback(payload: {
    rating: number;
    comment?: string;
    author_name?: string;
  }): Promise<{ id: number; rating: number; comment?: string | null }> {
    return request<{ id: number; rating: number; comment?: string | null }>("/api/feedback", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  listScheduledMeetings(): Promise<ScheduledMeeting[]> {
    return request<ScheduledMeeting[]>("/api/scheduled-meetings");
  },

  createScheduledMeeting(payload: {
    title: string;
    scheduled_at: string;
    duration_minutes?: number;
    meeting_link?: string;
    participants_text?: string;
  }): Promise<ScheduledMeeting> {
    return request<ScheduledMeeting>("/api/scheduled-meetings", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  updateScheduledMeeting(
    id: number,
    payload: {
      title?: string;
      scheduled_at?: string;
      duration_minutes?: number;
      meeting_link?: string;
      participants_text?: string;
      talking_points?: string;
      status?: string;
    }
  ): Promise<ScheduledMeeting> {
    return request<ScheduledMeeting>(`/api/scheduled-meetings/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },

  deleteScheduledMeeting(id: number): Promise<void> {
    return request<void>(`/api/scheduled-meetings/${id}`, { method: "DELETE" });
  },

  listChats(): Promise<ChatConversationSummary[]> {
    return request<ChatConversationSummary[]>("/api/chats");
  },

  createChat(payload: { question: string; meeting_id?: number }): Promise<ChatConversation> {
    return request<ChatConversation>("/api/chats", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  getChat(chatId: number): Promise<ChatConversation> {
    return request<ChatConversation>(`/api/chats/${chatId}`);
  },

  appendChatMessage(
    chatId: number,
    payload: { question: string; meeting_id?: number }
  ): Promise<ChatConversation> {
    return request<ChatConversation>(`/api/chats/${chatId}/messages`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  deleteChat(chatId: number): Promise<void> {
    return request<void>(`/api/chats/${chatId}`, { method: "DELETE" });
  },

  getDailyBriefConfig(): Promise<DailyBriefConfig> {
    return request<DailyBriefConfig>("/api/daily-brief/config");
  },

  updateDailyBriefConfig(
    payload: Partial<Omit<DailyBriefConfig, "id" | "updated_at">>
  ): Promise<DailyBriefConfig> {
    return request<DailyBriefConfig>("/api/daily-brief/config", {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  },

  listBots(): Promise<DemoBot[]> {
    return request<DemoBot[]>("/api/bots");
  },

  createBot(payload: { name: string; role: string; prompt: string }): Promise<DemoBot> {
    return request<DemoBot>("/api/bots", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  deleteBot(botId: number): Promise<void> {
    return request<void>(`/api/bots/${botId}`, { method: "DELETE" });
  },
};
