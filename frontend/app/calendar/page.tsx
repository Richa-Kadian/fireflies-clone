"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Bot, Calendar, Clock, Link2, Loader2, Mail, Plus, RefreshCw, Trash2, Users, Video, X } from "lucide-react";
import AppShell from "@/components/AppShell";
import CreateMeetingModal from "@/components/CreateMeetingModal";
import { useToast } from "@/components/ToastContext";
import { api } from "@/lib/api";
import type { ScheduledMeeting } from "@/lib/types";

interface NotetakerPrefs {
  autoJoin: boolean;
  selectionPolicy: "all" | "host_only" | "external";
  sendEmailRecap: boolean;
}

const NOTETAKER_PREFS_KEY = "fireflies_calendar_notetaker_prefs_v1";

function loadNotetakerPrefs(): NotetakerPrefs {
  if (typeof window === "undefined") {
    return { autoJoin: true, selectionPolicy: "all", sendEmailRecap: false };
  }
  try {
    const raw = window.localStorage.getItem(NOTETAKER_PREFS_KEY);
    if (!raw) return { autoJoin: true, selectionPolicy: "all", sendEmailRecap: false };
    const parsed = JSON.parse(raw);
    return {
      autoJoin: parsed.autoJoin !== false,
      selectionPolicy: parsed.selectionPolicy || "all",
      sendEmailRecap: Boolean(parsed.sendEmailRecap),
    };
  } catch {
    return { autoJoin: true, selectionPolicy: "all", sendEmailRecap: false };
  }
}

function CalendarContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();

  const [scheduled, setScheduled] = useState<ScheduledMeeting[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [providerModalOpen, setProviderModalOpen] = useState(false);
  const [liveBotOpen, setLiveBotOpen] = useState(false);

  const [title, setTitle] = useState("");
  const [dateStr, setDateStr] = useState(() => new Date().toISOString().slice(0, 10));
  const [timeStr, setTimeStr] = useState("14:00");
  const [durationMins, setDurationMins] = useState(30);
  const [meetingLink, setMeetingLink] = useState("");
  const [participantsText, setParticipantsText] = useState("");
  const [saving, setSaving] = useState(false);

  const [prefs, setPrefs] = useState<NotetakerPrefs>({
    autoJoin: true,
    selectionPolicy: "all",
    sendEmailRecap: false,
  });

  useEffect(() => {
    queueMicrotask(() => {
      setPrefs(loadNotetakerPrefs());
      if (searchParams.get("schedule") === "1") {
        setModalOpen(true);
      }
    });
  }, [searchParams]);

  const updatePrefs = (next: NotetakerPrefs) => {
    setPrefs(next);
    try {
      window.localStorage.setItem(NOTETAKER_PREFS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const fetchScheduled = useCallback(() => {
    setLoading(true);
    setError(null);
    api
      .listScheduledMeetings()
      .then(setScheduled)
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load calendar"))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    queueMicrotask(() => fetchScheduled());
  }, [fetchScheduled]);

  const handleScheduleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || saving) return;
    setSaving(true);
    try {
      const iso = new Date(`${dateStr}T${timeStr}:00`).toISOString();
      const created = await api.createScheduledMeeting({
        title: title.trim(),
        scheduled_at: iso,
        duration_minutes: durationMins,
        meeting_link: meetingLink.trim() || undefined,
        participants_text: participantsText.trim() || undefined,
      });
      setScheduled((prev) =>
        [...prev, created].sort(
          (a, b) => new Date(a.scheduled_at).getTime() - new Date(b.scheduled_at).getTime()
        )
      );
      setTitle("");
      setMeetingLink("");
      setParticipantsText("");
      setModalOpen(false);
      toast("Demo meeting scheduled locally");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to schedule meeting", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await api.deleteScheduledMeeting(id);
      setScheduled((prev) => prev.filter((s) => s.id !== id));
      toast("Scheduled meeting removed");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to delete", "error");
    }
  };

  return (
    <AppShell pageTitle="Scheduler" compactRail homeHeader hideMobileHeader>
      <div className="flex-1 overflow-y-auto bg-gradient-to-b from-white via-[#F9FAFB] to-[#F3F4F6] dark:from-[#111114] dark:via-[#111114] dark:to-[#15141C]">
        <div className="max-w-3xl mx-auto px-4 sm:px-8 py-6 md:py-12 space-y-10">
          {/* Mobile Header */}
          <div className="sm:hidden flex items-center justify-between">
            <h1 className="text-xl font-bold text-[var(--text-primary)]">Scheduler</h1>
            <Link
              href="/profile?from=%2Fcalendar"
              aria-label="Open Profile"
              className="w-8 h-8 rounded-lg bg-[#EC4899] text-white font-bold text-xs flex items-center justify-center"
            >
              R
            </Link>
          </div>

          {/* Full-Page Booking-Link Setup Hero (matching app.fireflies.ai/scheduler) */}
          <section className="py-4 sm:py-8 text-center space-y-5">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-[#EAECF0] dark:border-[#27272C] bg-white dark:bg-[#1B1B20] text-xs text-slate-600 dark:text-zinc-300 shadow-2xs">
              <Calendar className="w-3.5 h-3.5 text-[#3B82F6]" />
              <span>richa@acme.io (Demo)</span>
            </div>

            <div className="space-y-2">
              <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#111827] dark:text-white">
                Claim Your Booking Link
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-zinc-400 max-w-md mx-auto leading-relaxed">
                It&apos;s free and only takes a minute to set up. Connect your calendar to get
                started.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => setProviderModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-[#6E4AFF] hover:bg-[#5B45F8] text-white text-xs font-semibold shadow-sm transition"
              >
                <span>Get Started</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-[#E5E7EB] dark:border-[#2A2A30] bg-white dark:bg-[#1B1B20] hover:border-[#6E4AFF] text-xs font-medium text-[#111827] dark:text-zinc-100 transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Local Schedule</span>
              </button>
            </div>

            <p className="text-[11px] text-slate-400 dark:text-zinc-500">
              Read only — Fireflies asks before it writes anything.
            </p>

            {/* Calendar Illustration & Fred Mascot */}
            <div className="max-w-sm mx-auto rounded-2xl border border-[#EAECF0] dark:border-[#27272C] bg-white/80 dark:bg-[#17171C]/90 p-4 space-y-3 text-[11px] text-slate-500 dark:text-zinc-400 shadow-sm">
              <div className="grid grid-cols-3 gap-2 font-medium text-[#111827] dark:text-zinc-200">
                <span>Tue</span>
                <span>Wed</span>
                <span>Thu</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="h-3.5 rounded bg-slate-100 dark:bg-[#222229]" />
                <div className="h-3.5 rounded bg-slate-100 dark:bg-[#222229]" />
                <div className="h-3.5 rounded bg-slate-100 dark:bg-[#222229]" />
                <div className="h-3.5 rounded bg-slate-100 dark:bg-[#222229]" />
                <div className="h-3.5 rounded bg-[#6E4AFF]/35 border border-[#6E4AFF]/50" />
                <div className="h-3.5 rounded bg-slate-100 dark:bg-[#222229]" />
              </div>
              <div className="flex items-center justify-center gap-2 pt-1 text-xs text-slate-600 dark:text-zinc-300">
                <span className="w-6 h-6 rounded-full bg-[#6E4AFF]/15 text-[#6E4AFF] flex items-center justify-center">
                  <Bot className="w-3.5 h-3.5" />
                </span>
                <span>Fred suggests 1:00 PM · Demo Preview</span>
              </div>
            </div>
          </section>

          {/* Meetings Card */}
          <section className="rounded-2xl border border-[var(--border)] bg-[var(--bg-surface)] overflow-hidden">
            <div className="px-4 py-3.5 border-b border-[var(--border)] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-[#6E4AFF]" />
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">Meetings</h2>
                <span className="text-xs text-[var(--text-muted)]">({scheduled.length})</span>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(true)}
                aria-label="Schedule meeting"
                className="w-8 h-8 rounded-lg bg-[#F1EFFD] dark:bg-[#23203A] text-[#6E4AFF] flex items-center justify-center hover:opacity-90 transition"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4">
              {loading ? (
                <div className="py-8 flex items-center justify-center gap-2 text-xs text-[var(--text-muted)]">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Loading upcoming meetings...
                </div>
              ) : error ? (
                <div className="py-8 text-center space-y-3">
                  <p className="text-xs text-rose-500">{error}</p>
                  <button
                    type="button"
                    onClick={fetchScheduled}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--border)] text-xs font-medium hover:bg-[var(--bg-muted)]"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Retry
                  </button>
                </div>
              ) : scheduled.length === 0 ? (
                <div className="py-8 text-center space-y-3">
                  <p className="text-sm font-medium text-[var(--text-primary)]">
                    No upcoming meetings scheduled
                  </p>
                  <p className="text-xs text-[var(--text-muted)] max-w-xs mx-auto">
                    Schedule a demo meeting locally without sending external calendar invites.
                  </p>
                  <button
                    type="button"
                    onClick={() => setModalOpen(true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#6E4AFF] hover:bg-[#5B45F8] text-white text-xs font-semibold transition"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Schedule meeting
                  </button>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {scheduled.map((s) => (
                    <div
                      key={s.id}
                      className="p-3.5 rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)]/40 flex items-start justify-between gap-3"
                    >
                      <div className="min-w-0 space-y-1">
                        <p className="text-sm font-semibold text-[var(--text-primary)]">
                          {s.title}
                        </p>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {new Date(s.scheduled_at).toLocaleString(undefined, {
                              month: "short",
                              day: "numeric",
                              hour: "numeric",
                              minute: "2-digit",
                            })}{" "}
                            ({s.duration_minutes}m)
                          </span>
                          {s.participants_text && (
                            <span className="inline-flex items-center gap-1">
                              <Users className="w-3 h-3" />
                              {s.participants_text}
                            </span>
                          )}
                        </div>
                        {s.meeting_link && (
                          <p className="text-[11px] text-[#6E4AFF] truncate inline-flex items-center gap-1">
                            <Link2 className="w-3 h-3 shrink-0" />
                            {s.meeting_link}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDelete(s.id)}
                        aria-label={`Delete ${s.title}`}
                        className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* Fireflies Notetaker Preferences (Simulated Demo) */}
          <section className="rounded-2xl border border-[var(--border)] bg-[var(--bg-surface)] p-4 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Bot className="w-4 h-4 text-[#6E4AFF]" />
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                  Fireflies Notetaker Bot (Fred)
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setLiveBotOpen(true)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#6E4AFF] hover:bg-[#5B45F8] text-white text-[11px] font-semibold transition"
                >
                  <Video className="w-3 h-3" />
                  Invite Bot to Live Call
                </button>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[var(--bg-muted)] text-[var(--text-muted)]">
                  Simulated Demo
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-[var(--text-primary)]">
                  Auto join calendar meetings
                </p>
                <p className="text-[11px] text-[var(--text-muted)]">
                  Preference saved locally (no external calendar sync)
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={prefs.autoJoin}
                onClick={() => updatePrefs({ ...prefs, autoJoin: !prefs.autoJoin })}
                className={`w-10 h-6 rounded-full p-0.5 flex items-center transition ${
                  prefs.autoJoin
                    ? "bg-[#6E4AFF] justify-end"
                    : "bg-slate-300 dark:bg-zinc-700 justify-start"
                }`}
              >
                <span className="w-5 h-5 rounded-full bg-white shadow" />
              </button>
            </div>

            <div className="flex items-center justify-between gap-3 pt-2 border-t border-[var(--border)]">
              <span className="text-xs font-medium text-[var(--text-primary)]">
                Meeting selection policy
              </span>
              <select
                value={prefs.selectionPolicy}
                onChange={(e) =>
                  updatePrefs({
                    ...prefs,
                    selectionPolicy: e.target.value as NotetakerPrefs["selectionPolicy"],
                  })
                }
                className="px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] text-xs"
              >
                <option value="all">All calendar events</option>
                <option value="host_only">Only meetings I host</option>
                <option value="external">External meetings only</option>
              </select>
            </div>

            <div className="flex items-center justify-between gap-3 pt-2 border-t border-[var(--border)]">
              <div>
                <p className="text-xs font-medium text-[var(--text-primary)]">Send email recap</p>
                <p className="text-[11px] text-[var(--text-muted)]">
                  Demo toggle (emails are not sent)
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={prefs.sendEmailRecap}
                onClick={() => updatePrefs({ ...prefs, sendEmailRecap: !prefs.sendEmailRecap })}
                className={`w-10 h-6 rounded-full p-0.5 flex items-center transition ${
                  prefs.sendEmailRecap
                    ? "bg-[#6E4AFF] justify-end"
                    : "bg-slate-300 dark:bg-zinc-700 justify-start"
                }`}
              >
                <span className="w-5 h-5 rounded-full bg-white shadow" />
              </button>
            </div>
          </section>
        </div>
      </div>

      {/* Schedule Meeting Calendar Provider Modal (matching Image 1) */}
      {providerModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          onClick={() => setProviderModalOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Schedule Meeting Provider"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl border border-[var(--border)] bg-[var(--bg-surface)] shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-[var(--border)] flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                Connect Calendar (Demo)
              </h3>
              <button
                type="button"
                onClick={() => setProviderModalOpen(false)}
                aria-label="Close schedule provider modal"
                className="p-1 rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-muted)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3">
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                External Google/Outlook calendar OAuth is a demo placeholder here. Choose a
                provider below to open the local SQLite scheduler (auto-joining live calls is
                simulated).
              </p>

              <button
                type="button"
                onClick={() => {
                  setProviderModalOpen(false);
                  toast("Google Calendar OAuth is Coming Soon — opening local demo scheduler.", "info");
                  setModalOpen(true);
                }}
                className="w-full flex items-center justify-center gap-2.5 py-2.5 px-4 rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] hover:border-[#6E4AFF] text-xs font-semibold text-[var(--text-primary)] transition"
              >
                <Calendar className="w-4 h-4 text-[#3B82F6]" />
                <span>Google Calendar</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setProviderModalOpen(false);
                  toast("Microsoft Outlook OAuth is Coming Soon — opening local demo scheduler.", "info");
                  setModalOpen(true);
                }}
                className="w-full flex items-center justify-center gap-2.5 py-2.5 px-4 rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] hover:border-[#6E4AFF] text-xs font-semibold text-[var(--text-primary)] transition"
              >
                <Mail className="w-4 h-4 text-[#0EA5E9]" />
                <span>Microsoft Outlook</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setProviderModalOpen(false);
                  setModalOpen(true);
                }}
                className="w-full py-2 rounded-xl bg-[#6E4AFF] hover:bg-[#5B45F8] text-white text-xs font-semibold transition"
              >
                Schedule Local Demo Meeting
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Schedule Meeting Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/50 p-0 md:p-4"
          onClick={() => setModalOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Schedule meeting"
        >
          <form
            onSubmit={handleScheduleSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full md:max-w-md bg-[var(--bg-surface)] border border-[var(--border)] rounded-t-3xl md:rounded-2xl shadow-2xl p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-[var(--text-primary)]">
                Schedule meeting (Local Demo)
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 rounded-lg text-[var(--text-muted)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-medium mb-1">Meeting title *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Architecture Sync"
                  className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] focus:outline-none focus:ring-2 focus:ring-[#6E4AFF]"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block font-medium mb-1">Date</label>
                  <input
                    type="date"
                    value={dateStr}
                    onChange={(e) => setDateStr(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)]"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">Time</label>
                  <input
                    type="time"
                    value={timeStr}
                    onChange={(e) => setTimeStr(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)]"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">Duration</label>
                  <select
                    value={durationMins}
                    onChange={(e) => setDurationMins(Number(e.target.value))}
                    className="w-full px-2 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)]"
                  >
                    <option value={15}>15m</option>
                    <option value={30}>30m</option>
                    <option value={45}>45m</option>
                    <option value={60}>60m</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-medium mb-1">Meeting link (Optional)</label>
                <input
                  type="url"
                  value={meetingLink}
                  onChange={(e) => setMeetingLink(e.target.value)}
                  placeholder="https://meet.google.com/..."
                  className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)]"
                />
              </div>

              <div>
                <label className="block font-medium mb-1">Participants (Optional)</label>
                <input
                  type="text"
                  value={participantsText}
                  onChange={(e) => setParticipantsText(e.target.value)}
                  placeholder="Richa Kadian, Sarah Chen"
                  className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)]"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-[var(--border)] text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!title.trim() || saving}
                className="px-4 py-2 rounded-xl bg-[#6E4AFF] hover:bg-[#5B45F8] disabled:opacity-40 text-white text-xs font-semibold"
              >
                {saving ? "Saving..." : "Schedule"}
              </button>
            </div>
          </form>
        </div>
      )}
      <CreateMeetingModal
        open={liveBotOpen}
        initialTab="live"
        onClose={() => setLiveBotOpen(false)}
        onCreated={(m) => router.push(`/meetings/${m.id}?from=calendar`)}
      />
    </AppShell>
  );
}

export default function CalendarPage() {
  return (
    <Suspense fallback={<div className="p-6 text-xs text-slate-400">Loading calendar...</div>}>
      <CalendarContent />
    </Suspense>
  );
}
