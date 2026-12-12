"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Calendar,
  CheckCircle2,
  Circle,
  ExternalLink,
  ListChecks,
  Loader2,
  Play,
  Radio,
  Square,
  X,
} from "lucide-react";
import { api } from "@/lib/api";
import { formatMeetingDate } from "@/lib/format";
import type { ActionItem, MeetingListItem, ScheduledMeeting } from "@/lib/types";
import { useToast } from "./ToastContext";

export interface AssistantPrefs {
  enabled: boolean;
  dailyBrief: boolean;
  meetingPrep: boolean;
}

const PREFS_KEY = "fireflies_personal_assistant_prefs_v1";

export function loadAssistantPrefs(): AssistantPrefs {
  if (typeof window === "undefined") {
    return { enabled: true, dailyBrief: true, meetingPrep: true };
  }
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (!raw) return { enabled: true, dailyBrief: true, meetingPrep: true };
    const parsed = JSON.parse(raw);
    return {
      enabled: parsed.enabled !== false,
      dailyBrief: parsed.dailyBrief !== false,
      meetingPrep: parsed.meetingPrep !== false,
    };
  } catch {
    return { enabled: true, dailyBrief: true, meetingPrep: true };
  }
}

export function saveAssistantPrefs(prefs: AssistantPrefs): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // ignore
  }
}

export function ManagePersonalAssistantSheet({
  open,
  prefs,
  onSave,
  onClose,
}: {
  open: boolean;
  prefs: AssistantPrefs;
  onSave: (next: AssistantPrefs) => void;
  onClose: () => void;
}) {
  const [dailyBrief, setDailyBrief] = useState(prefs.dailyBrief);
  const [meetingPrep, setMeetingPrep] = useState(prefs.meetingPrep);

  useEffect(() => {
    if (open) {
      queueMicrotask(() => {
        setDailyBrief(prefs.dailyBrief);
        setMeetingPrep(prefs.meetingPrep);
      });
    }
  }, [open, prefs.dailyBrief, prefs.meetingPrep]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/50 backdrop-blur-[1px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Manage Personal Assistant"
    >
      <div
        className="w-full md:max-w-md bg-[var(--bg-surface)] border border-[var(--border)] rounded-t-3xl md:rounded-2xl shadow-2xl px-5 pt-3 pb-6 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-center md:hidden">
          <div className="w-10 h-1 rounded-full bg-[var(--border)]" />
        </div>

        <div className="relative flex items-center justify-center">
          <h2 className="text-[17px] font-semibold text-[var(--text-primary)]">
            Manage Personal Assistant
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="hidden md:flex absolute right-0 p-1 rounded-full text-[var(--text-muted)] hover:bg-[var(--bg-muted)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3">
          {/* Tasks (Always on) */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-subtle)]/50 overflow-hidden">
            <div className="p-3.5 flex items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <ListChecks className="w-4 h-4 text-[#F97316]" />
                  <span className="text-sm font-semibold text-[var(--text-primary)]">Tasks</span>
                  <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-600 dark:text-cyan-400">
                    FREE
                  </span>
                </div>
                <p className="text-xs text-[var(--text-secondary)]">
                  Automatically track action items &amp; task owners from your meetings.
                </p>
              </div>
              <button
                type="button"
                disabled
                aria-label="Tasks always enabled"
                className="w-10 h-6 rounded-full bg-slate-300 dark:bg-zinc-700 p-0.5 flex items-center justify-end opacity-75 cursor-not-allowed shrink-0"
              >
                <span className="w-5 h-5 rounded-full bg-white shadow" />
              </button>
            </div>
            <div className="px-3.5 py-2 bg-[var(--bg-muted)]/70 border-t border-[var(--border)] text-[11px] text-[var(--text-muted)] text-center">
              Always on. Doesn&apos;t use AI credits.
            </div>
          </div>

          {/* Daily Brief */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-subtle)]/50 p-3.5 flex items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Radio className="w-4 h-4 text-[#EC4899]" />
                <span className="text-sm font-semibold text-[var(--text-primary)]">
                  Daily Brief
                </span>
              </div>
              <p className="text-xs text-[var(--text-secondary)]">
                Get a daily recap of action items, blockers, key mentions &amp; popular topics.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={dailyBrief}
              aria-label="Toggle Daily Brief"
              onClick={() => setDailyBrief((v) => !v)}
              className={`w-10 h-6 rounded-full p-0.5 flex items-center transition shrink-0 ${
                dailyBrief ? "bg-[#111827] dark:bg-[#6E4AFF] justify-end" : "bg-slate-300 dark:bg-zinc-700 justify-start"
              }`}
            >
              <span className="w-5 h-5 rounded-full bg-white shadow" />
            </button>
          </div>

          {/* Meeting Prep */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-subtle)]/50 p-3.5 flex items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-[#06B6D4]" />
                <span className="text-sm font-semibold text-[var(--text-primary)]">
                  Meeting Prep
                </span>
              </div>
              <p className="text-xs text-[var(--text-secondary)]">
                Prep for upcoming meetings with past context &amp; open items.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={meetingPrep}
              aria-label="Toggle Meeting Prep"
              onClick={() => setMeetingPrep((v) => !v)}
              className={`w-10 h-6 rounded-full p-0.5 flex items-center transition shrink-0 ${
                meetingPrep ? "bg-[#111827] dark:bg-[#6E4AFF] justify-end" : "bg-slate-300 dark:bg-zinc-700 justify-start"
              }`}
            >
              <span className="w-5 h-5 rounded-full bg-white shadow" />
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            onSave({ ...prefs, dailyBrief, meetingPrep });
            onClose();
          }}
          className="w-full py-3 rounded-xl bg-[#6E4AFF] hover:bg-[#5B45F8] text-white text-sm font-semibold transition"
        >
          Done
        </button>
      </div>
    </div>
  );
}

interface TaskWithMeeting {
  item: ActionItem;
  meetingId: number;
  meetingTitle: string;
}

export function TasksDrawer({
  open,
  onClose,
  onTasksChanged,
}: {
  open: boolean;
  onClose: () => void;
  onTasksChanged: () => void;
}) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [tasks, setTasks] = useState<TaskWithMeeting[]>([]);
  const [filter, setFilter] = useState<"pending" | "completed" | "all">("pending");

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    queueMicrotask(() => setLoading(true));
    api
      .listMeetings({ sort: "newest" })
      .then(async (meetings) => {
        const withItems = meetings.filter((m) => m.action_items_count > 0);
        const details = await Promise.all(
          withItems.map((m) => api.getMeeting(m.id).catch(() => null))
        );
        if (cancelled) return;
        const collected: TaskWithMeeting[] = [];
        for (const d of details) {
          if (!d) continue;
          for (const item of d.action_items) {
            collected.push({ item, meetingId: d.id, meetingTitle: d.title });
          }
        }
        setTasks(collected);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open]);

  const toggleTask = async (entry: TaskWithMeeting) => {
    const nextCompleted = !entry.item.is_completed;
    try {
      const updated = await api.updateActionItem(entry.item.id, {
        is_completed: nextCompleted,
      });
      setTasks((prev) =>
        prev.map((t) => (t.item.id === entry.item.id ? { ...t, item: updated } : t))
      );
      onTasksChanged();
      toast(nextCompleted ? "Task marked completed" : "Task reopened");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to update task", "error");
    }
  };

  if (!open) return null;

  const visible = tasks.filter((t) => {
    if (filter === "pending") return !t.item.is_completed;
    if (filter === "completed") return t.item.is_completed;
    return true;
  });
  const pendingCount = tasks.filter((t) => !t.item.is_completed).length;
  const completedCount = tasks.filter((t) => t.item.is_completed).length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/50 backdrop-blur-[1px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Tasks Overview"
    >
      <div
        className="w-full md:max-w-lg max-h-[85vh] flex flex-col bg-[var(--bg-surface)] border border-[var(--border)] rounded-t-3xl md:rounded-2xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 pt-4 pb-3 border-b border-[var(--border)] flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-[var(--text-primary)]">Tasks</h2>
            <p className="text-xs text-[var(--text-muted)]">
              {pendingCount} pending · {completedCount} completed
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close tasks"
            className="p-1.5 rounded-full text-[var(--text-muted)] hover:bg-[var(--bg-muted)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 py-2.5 flex items-center gap-1.5 border-b border-[var(--border)] text-xs">
          {(
            [
              { id: "pending", label: `Pending (${pendingCount})` },
              { id: "completed", label: `Completed (${completedCount})` },
              { id: "all", label: `All (${tasks.length})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1 rounded-full font-medium transition ${
                filter === tab.id
                  ? "bg-[#6E4AFF] text-white"
                  : "bg-[var(--bg-muted)] text-[var(--text-secondary)]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {loading ? (
            <div className="py-10 flex items-center justify-center gap-2 text-xs text-[var(--text-muted)]">
              <Loader2 className="w-4 h-4 animate-spin" />
              Loading tasks from SQLite...
            </div>
          ) : visible.length === 0 ? (
            <div className="py-10 text-center text-xs text-[var(--text-muted)]">
              No {filter === "all" ? "" : filter} tasks found.
            </div>
          ) : (
            visible.map((entry) => (
              <div
                key={entry.item.id}
                className="p-3 rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)]/40 flex items-start gap-3"
              >
                <button
                  type="button"
                  onClick={() => toggleTask(entry)}
                  aria-label={
                    entry.item.is_completed ? "Mark task incomplete" : "Mark task complete"
                  }
                  className="mt-0.5 text-[#6E4AFF] shrink-0"
                >
                  {entry.item.is_completed ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  ) : (
                    <Circle className="w-4 h-4 text-slate-400 hover:text-[#6E4AFF]" />
                  )}
                </button>
                <div className="min-w-0 flex-1 space-y-1">
                  <p
                    className={`text-xs font-medium ${
                      entry.item.is_completed
                        ? "line-through text-[var(--text-muted)]"
                        : "text-[var(--text-primary)]"
                    }`}
                  >
                    {entry.item.text}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--text-muted)]">
                    {entry.item.assignee && (
                      <span className="px-1.5 py-0.5 rounded bg-[var(--bg-muted)]">
                        {entry.item.assignee}
                      </span>
                    )}
                    {entry.item.due_date && <span>Due: {entry.item.due_date}</span>}
                    <Link
                      href={`/meetings/${entry.meetingId}?from=home`}
                      onClick={onClose}
                      className="text-[#6E4AFF] hover:underline inline-flex items-center gap-0.5"
                    >
                      {entry.meetingTitle}
                      <ExternalLink className="w-2.5 h-2.5" />
                    </Link>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export function DailyBriefDrawer({
  open,
  meetings,
  onClose,
}: {
  open: boolean;
  meetings: MeetingListItem[];
  onClose: () => void;
}) {
  const { toast } = useToast();
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => {
    if (!open && typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      queueMicrotask(() => setSpeaking(false));
    }
  }, [open]);

  if (!open) return null;

  const recent = meetings.slice(0, 5);
  const totalPending = recent.reduce(
    (acc, m) => acc + Math.max(0, m.action_items_count - m.completed_action_items_count),
    0
  );

  const toggleSpeak = () => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      toast("Browser speech synthesis is unavailable in this environment.", "info");
      return;
    }
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    if (recent.length === 0) {
      toast("No meetings available to read aloud.", "info");
      return;
    }
    const text = `Daily Brief: You have ${recent.length} recent meetings and ${totalPending} pending action items. ${recent
      .map((m) => `${m.title}. ${m.summary_overview || ""}`)
      .join(" ")}`;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(utterance);
    setSpeaking(true);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/50 backdrop-blur-[1px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Daily Brief"
    >
      <div
        className="w-full md:max-w-lg max-h-[85vh] flex flex-col bg-[var(--bg-surface)] border border-[var(--border)] rounded-t-3xl md:rounded-2xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 pt-4 pb-3 border-b border-[var(--border)] flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-[var(--text-primary)]">Daily Brief</h2>
            <p className="text-xs text-[var(--text-muted)]">
              Local deterministic recap · {recent.length} recent meetings · {totalPending} open tasks
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleSpeak}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#EC4899]/15 text-[#EC4899] text-xs font-semibold hover:bg-[#EC4899]/25 transition"
            >
              {speaking ? <Square className="w-3 h-3" /> : <Play className="w-3 h-3" />}
              {speaking ? "Stop" : "Listen"}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close daily brief"
              className="p-1.5 rounded-full text-[var(--text-muted)] hover:bg-[var(--bg-muted)]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {recent.length === 0 ? (
            <div className="py-10 text-center text-xs text-[var(--text-muted)]">
              No completed meetings yet. Capture or upload a meeting to populate your Daily Brief.
            </div>
          ) : (
            recent.map((m) => (
              <Link
                key={m.id}
                href={`/meetings/${m.id}?from=home`}
                onClick={onClose}
                className="block p-3.5 rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)]/40 hover:border-[#6E4AFF] transition space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--text-primary)] truncate">
                    {m.title}
                  </span>
                  <span className="text-[11px] text-[var(--text-muted)] shrink-0">
                    {formatMeetingDate(m.date)}
                  </span>
                </div>
                {m.summary_overview && (
                  <p className="text-xs text-[var(--text-secondary)] line-clamp-3">
                    {m.summary_overview}
                  </p>
                )}
                <div className="flex items-center gap-3 text-[11px] text-[var(--text-muted)]">
                  <span>{m.action_items_count} action items</span>
                  <span>{m.participants.length} participants</span>
                </div>
              </Link>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export function MeetingPrepDrawer({
  open,
  scheduled,
  recentMeetings,
  onClose,
}: {
  open: boolean;
  scheduled: ScheduledMeeting[];
  recentMeetings: MeetingListItem[];
  onClose: () => void;
}) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/50 backdrop-blur-[1px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Meeting Prep"
    >
      <div
        className="w-full md:max-w-lg max-h-[85vh] flex flex-col bg-[var(--bg-surface)] border border-[var(--border)] rounded-t-3xl md:rounded-2xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 pt-4 pb-3 border-b border-[var(--border)] flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-[var(--text-primary)]">Meeting Prep</h2>
            <p className="text-xs text-[var(--text-muted)]">
              {scheduled.length} upcoming demo meeting{scheduled.length === 1 ? "" : "s"}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close meeting prep"
            className="p-1.5 rounded-full text-[var(--text-muted)] hover:bg-[var(--bg-muted)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {scheduled.length === 0 ? (
            <div className="py-8 text-center space-y-3">
              <p className="text-xs text-[var(--text-muted)]">
                No upcoming meetings scheduled yet.
              </p>
              <Link
                href="/calendar?schedule=1"
                onClick={onClose}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#6E4AFF] text-white text-xs font-semibold"
              >
                Schedule a meeting
              </Link>
            </div>
          ) : (
            scheduled.map((s) => (
              <div
                key={s.id}
                className="p-3.5 rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)]/40 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--text-primary)]">
                    {s.title}
                  </span>
                  <span className="text-[11px] px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-600 dark:text-cyan-400 font-medium">
                    {s.duration_minutes}m
                  </span>
                </div>
                <p className="text-[11px] text-[var(--text-muted)]">
                  {new Date(s.scheduled_at).toLocaleString()}
                </p>
                {s.participants_text && (
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    Participants: {s.participants_text}
                  </p>
                )}
              </div>
            ))
          )}

          {recentMeetings.length > 0 && (
            <div className="pt-2 border-t border-[var(--border)] space-y-2">
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Recent Context
              </h3>
              {recentMeetings.slice(0, 2).map((m) => (
                <Link
                  key={m.id}
                  href={`/meetings/${m.id}?from=home`}
                  onClick={onClose}
                  className="block p-2.5 rounded-lg border border-[var(--border)] hover:border-[#6E4AFF] text-xs"
                >
                  <p className="font-medium text-[var(--text-primary)]">{m.title}</p>
                  {m.summary_overview && (
                    <p className="text-[11px] text-[var(--text-muted)] line-clamp-2 mt-0.5">
                      {m.summary_overview}
                    </p>
                  )}
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
