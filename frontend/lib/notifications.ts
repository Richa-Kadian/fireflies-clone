"use client";

import type { MeetingListItem, ScheduledMeeting } from "./types";

export type NotificationCategory = "all" | "updates" | "auto_fill" | "status";

export interface AppNotification {
  id: string;
  title: string;
  description: string;
  category: Exclude<NotificationCategory, "all">;
  timestamp: string;
  meetingId?: number;
  href?: string;
  read: boolean;
}

const READ_STORAGE_KEY = "fireflies_read_notification_ids_v1";
const CUSTOM_NOTIFS_STORAGE_KEY = "fireflies_custom_notifications_v1";

export function loadReadNotificationIds(): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = window.localStorage.getItem(READ_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.map(String)) : new Set();
  } catch {
    return new Set();
  }
}

export function saveReadNotificationIds(ids: Set<string>): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(READ_STORAGE_KEY, JSON.stringify(Array.from(ids)));
  } catch {
    // ignore storage quota errors
  }
}

export function loadCustomNotifications(): AppNotification[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(CUSTOM_NOTIFS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function pushCustomNotification(
  notif: Omit<AppNotification, "id" | "timestamp" | "read"> & { id?: string }
): void {
  if (typeof window === "undefined") return;
  try {
    const existing = loadCustomNotifications();
    const id = notif.id || `custom-${Date.now()}`;
    if (existing.some((n) => n.id === id)) return;
    const entry: AppNotification = {
      id,
      title: notif.title,
      description: notif.description,
      category: notif.category,
      meetingId: notif.meetingId,
      href: notif.href,
      timestamp: new Date().toISOString(),
      read: false,
    };
    const next = [entry, ...existing].slice(0, 20);
    window.localStorage.setItem(CUSTOM_NOTIFS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
}

export function buildDerivedNotifications(
  meetings: MeetingListItem[],
  scheduled: ScheduledMeeting[] = [],
  readIds: Set<string> = loadReadNotificationIds()
): AppNotification[] {
  const items: AppNotification[] = [];
  const seen = new Set<string>();

  for (const custom of loadCustomNotifications()) {
    if (!seen.has(custom.id)) {
      seen.add(custom.id);
      items.push({ ...custom, read: readIds.has(custom.id) });
    }
  }

  for (const m of meetings.slice(0, 6)) {
    const statusId = `meeting-status-${m.id}-${m.processing_status || "completed"}`;
    if (!seen.has(statusId)) {
      seen.add(statusId);
      const isFailed = m.processing_status === "failed";
      const isProcessing =
        m.processing_status &&
        m.processing_status !== "completed" &&
        m.processing_status !== "failed";
      items.push({
        id: statusId,
        title: isFailed
          ? `Processing failed: ${m.title}`
          : isProcessing
            ? `Processing ${m.title}`
            : `Meeting notes ready: ${m.title}`,
        description: isFailed
          ? m.processing_error || "Check transcript or retry processing."
          : `${m.segments_count} transcript segments · ${m.action_items_count} action items`,
        category: isFailed || isProcessing ? "status" : "updates",
        timestamp: m.date,
        meetingId: m.id,
        href: `/meetings/${m.id}`,
        read: readIds.has(statusId),
      });
    }

    if (m.action_items_count > 0) {
      const autoFillId = `meeting-autofill-${m.id}`;
      if (!seen.has(autoFillId)) {
        seen.add(autoFillId);
        const pending = Math.max(0, m.action_items_count - m.completed_action_items_count);
        items.push({
          id: autoFillId,
          title: `Auto-Fill extracted ${m.action_items_count} tasks`,
          description: `${m.title} · ${pending} pending, ${m.completed_action_items_count} completed`,
          category: "auto_fill",
          timestamp: m.date,
          meetingId: m.id,
          href: `/meetings/${m.id}`,
          read: readIds.has(autoFillId),
        });
      }
    }
  }

  for (const s of scheduled.slice(0, 3)) {
    const schedId = `scheduled-${s.id}`;
    if (!seen.has(schedId)) {
      seen.add(schedId);
      items.push({
        id: schedId,
        title: `Upcoming meeting: ${s.title}`,
        description: `Scheduled for ${new Date(s.scheduled_at).toLocaleString()} (${s.duration_minutes}m)`,
        category: "status",
        timestamp: s.scheduled_at,
        href: "/calendar",
        read: readIds.has(schedId),
      });
    }
  }

  return items.sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );
}
