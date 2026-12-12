"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  Bot,
  Calendar,
  HardDrive,
  Hash,
  Info,
  Layers,
  ListChecks,
  Menu,
  Mic,
  Play,
  Plus,
  Radio,
  Settings,
  Smartphone,
  Sparkles,
  User,
  Video,
  X,
} from "lucide-react";
import AppShell from "@/components/AppShell";
import CaptureSheet from "@/components/CaptureSheet";
import CreateMeetingModal, { type CaptureTab } from "@/components/CreateMeetingModal";
import NotificationsControl from "@/components/NotificationsControl";
import {
  DailyBriefDrawer,
  loadAssistantPrefs,
  ManagePersonalAssistantSheet,
  MeetingPrepDrawer,
  saveAssistantPrefs,
  TasksDrawer,
  type AssistantPrefs,
} from "@/components/PersonalAssistantDrawers";
import { useToast } from "@/components/ToastContext";
import { api } from "@/lib/api";
import { formatTimestamp } from "@/lib/format";
import type { GlobalSearchHit, MeetingListItem, ScheduledMeeting } from "@/lib/types";

function getTimeGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good Morning";
  if (hour < 17) return "Good Afternoon";
  return "Good Evening";
}

function getMeetingAvatarColor(id: number): string {
  const colors = ["#EC4899", "#6E4AFF", "#0EA5E9", "#10B981", "#F59E0B"];
  return colors[id % colors.length];
}

function formatSummaryPreview(raw: string): string {
  return raw
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/\*\*(.*?)\*\*/g, "$1")
    .replace(/\*(.*?)\*/g, "$1")
    .replace(/`(.*?)`/g, "$1")
    .replace(/^[-*]\s+/gm, "• ")
    .replace(/\n{2,}/g, " · ")
    .replace(/\n/g, " ")
    .trim();
}

export default function FirefliesHomePage() {
  const router = useRouter();
  const { toast } = useToast();
  const recentRef = useRef<HTMLElement>(null);

  const [prompt, setPrompt] = useState("");
  const [searching, setSearching] = useState(false);
  const [hits, setHits] = useState<GlobalSearchHit[] | null>(null);
  const [askAnswer, setAskAnswer] = useState<string | null>(null);

  const [allMeetings, setAllMeetings] = useState<MeetingListItem[]>([]);
  const [scheduledMeetings, setScheduledMeetings] = useState<ScheduledMeeting[]>([]);
  const [loadingMeetings, setLoadingMeetings] = useState(true);

  const [captureSheetOpen, setCaptureSheetOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [captureTab, setCaptureTab] = useState<CaptureTab>("live");

  const [menuOpen, setMenuOpen] = useState(false);
  const [prefs, setPrefs] = useState<AssistantPrefs>({
    enabled: true,
    dailyBrief: true,
    meetingPrep: true,
  });
  const [manageOpen, setManageOpen] = useState(false);
  const [tasksOpen, setTasksOpen] = useState(false);
  const [dailyBriefOpen, setDailyBriefOpen] = useState(false);
  const [meetingPrepOpen, setMeetingPrepOpen] = useState(false);
  const [greeting, setGreeting] = useState("Good Morning");

  const refreshHomeData = useCallback(() => {
    setLoadingMeetings(true);
    Promise.all([
      api.listMeetings({ sort: "newest" }).catch(() => [] as MeetingListItem[]),
      api.listScheduledMeetings().catch(() => [] as ScheduledMeeting[]),
    ])
      .then(([meetings, scheduled]) => {
        setAllMeetings(meetings);
        setScheduledMeetings(scheduled);
      })
      .finally(() => setLoadingMeetings(false));
  }, []);

  useEffect(() => {
    queueMicrotask(() => {
      setPrefs(loadAssistantPrefs());
      setGreeting(getTimeGreeting());
      refreshHomeData();
    });
  }, [refreshHomeData]);

  const handlePrefsChange = (next: AssistantPrefs) => {
    setPrefs(next);
    saveAssistantPrefs(next);
  };

  const pendingTasksCount = allMeetings.reduce(
    (acc, m) => acc + Math.max(0, m.action_items_count - m.completed_action_items_count),
    0
  );
  const upcomingCount = scheduledMeetings.filter((s) => s.status !== "completed").length;
  const recentMeetings = allMeetings.slice(0, 5);

  const handleAskSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = prompt.trim();
    if (!q || searching) return;

    setSearching(true);
    setHits(null);
    setAskAnswer(null);
    try {
      const [searchHits, fredRes] = await Promise.all([
        api.globalSearch(q).catch(() => []),
        recentMeetings[0]
          ? api.askFred(recentMeetings[0].id, q).catch(() => null)
          : Promise.resolve(null),
      ]);
      setHits(searchHits.slice(0, 5));
      if (fredRes?.answer) {
        setAskAnswer(fredRes.answer);
      }
    } finally {
      setSearching(false);
    }
  };

  return (
    <AppShell pageTitle="Home" hideMobileHeader>
      <div className="flex-1 overflow-y-auto bg-[var(--bg-canvas)]">
        {/* Mobile Header */}
        <div className="md:hidden px-4 pt-3.5 pb-3 flex items-center justify-between gap-3 bg-[var(--bg-surface)] border-b border-[var(--border)]">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Open workspace menu"
              className="p-1.5 -ml-1.5 rounded-lg text-[var(--text-primary)] hover:bg-[var(--bg-muted)]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-[16px] font-semibold text-[var(--text-primary)] truncate">
              {greeting}, Richa
            </h1>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <NotificationsControl />
            <button
              type="button"
              onClick={() => setCaptureSheetOpen(true)}
              aria-label="Open Capture"
              className="w-8 h-8 rounded-lg bg-[#6E4AFF] text-white flex items-center justify-center shrink-0 hover:bg-[#5B45F8] transition"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="px-4 py-6 md:py-10 flex flex-col items-center">
          <div className="w-full max-w-2xl space-y-6">
            {/* 1. Primary AskFred Input Box (Hero) */}
            <section className="space-y-4">
              <h2 className="text-xl sm:text-2xl font-bold text-center tracking-tight text-[#111827] dark:text-white">
                How can I help you today?
              </h2>

              <form
                onSubmit={handleAskSubmit}
                className="rounded-2xl border border-[#EAECF0] dark:border-[#2A2A32] bg-white dark:bg-[#1A1A20] p-4 shadow-sm focus-within:ring-2 focus-within:ring-[#6E4AFF] transition"
              >
                <textarea
                  rows={2}
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleAskSubmit(e);
                    }
                  }}
                  placeholder="Ask, find, or tell me what to do next"
                  className="w-full resize-none bg-transparent text-sm text-[#111827] dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:outline-none"
                />
                <div className="flex items-center justify-between pt-2">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setCaptureTab("transcript");
                        setCreateOpen(true);
                      }}
                      title="Upload transcript or attach meeting"
                      aria-label="Attach or upload transcript"
                      className="p-2 rounded-lg text-slate-500 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-[#24242C] transition"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => router.push("/ai-skills")}
                      title="AI Skills"
                      aria-label="Open AI Skills"
                      className="p-2 rounded-lg text-slate-500 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-[#24242C] transition"
                    >
                      <Layers className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setCaptureTab("record");
                        setCreateOpen(true);
                      }}
                      title="Record audio"
                      aria-label="Record audio"
                      className="p-2 rounded-lg text-slate-500 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-[#24242C] transition"
                    >
                      <Mic className="w-4 h-4" />
                    </button>
                    <button
                      type="submit"
                      disabled={!prompt.trim() || searching}
                      aria-label="Submit prompt"
                      className="w-8 h-8 rounded-lg bg-[#6E4AFF] hover:bg-[#5B45F8] disabled:opacity-40 text-white flex items-center justify-center transition"
                    >
                      <ArrowUp className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </form>
            </section>

            {/* AskFred / Global Search Results */}
            {(askAnswer || (hits && hits.length > 0) || (hits && hits.length === 0)) && (
              <div className="rounded-xl border border-[#EAECF0] dark:border-[#2A2A32] bg-white dark:bg-[#1A1A20] p-4 space-y-3">
                {askAnswer && (
                  <div className="space-y-1">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#6E4AFF]">
                      <Sparkles className="w-3.5 h-3.5" />
                      AskFred (Latest Meeting)
                    </div>
                    <p className="text-xs text-slate-700 dark:text-zinc-200 leading-relaxed">
                      {askAnswer}
                    </p>
                  </div>
                )}

                {hits && hits.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Matching Transcripts
                    </p>
                    {hits.map((hit) => (
                      <button
                        key={hit.segment_id}
                        type="button"
                        onClick={() =>
                          router.push(
                            `/meetings/${hit.meeting_id}?t=${Math.floor(hit.start_time)}&from=home`
                          )
                        }
                        className="w-full text-left p-2.5 rounded-lg bg-[#F9FAFB] dark:bg-[#141418] hover:bg-[#F1EFFD] dark:hover:bg-[#23203A] transition"
                      >
                        <div className="flex items-center justify-between text-xs font-semibold text-[#5B45F8]">
                          <span>{hit.meeting_title}</span>
                          <span className="font-mono text-[11px] text-slate-400">
                            {formatTimestamp(hit.start_time)}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 dark:text-zinc-300 line-clamp-1 mt-0.5">
                          <span className="font-medium">{hit.speaker_name}:</span> {hit.text}
                        </p>
                      </button>
                    ))}
                  </div>
                )}

                {hits && hits.length === 0 && !askAnswer && (
                  <p className="text-xs text-slate-500 text-center">
                    No matching transcripts found. Try another keyword or open a meeting.
                  </p>
                )}
              </div>
            )}

            {/* 2. Fireflies Shortcut Cards (Connect Slack, Connect Drive, Get mobile app, Recent meetings) */}
            <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <button
                type="button"
                onClick={() => router.push("/integrations")}
                className="text-left p-3.5 rounded-xl border border-[#EAECF0] dark:border-[#2A2A32] bg-white dark:bg-[#1A1A20] hover:border-[#6E4AFF] transition flex flex-col justify-between gap-3 min-h-[104px]"
              >
                <div className="w-8 h-8 rounded-lg bg-purple-50 dark:bg-[#24242C] flex items-center justify-center shrink-0">
                  <Hash className="w-4 h-4 text-[#E01E5A]" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#111827] dark:text-white truncate">
                    Connect Slack
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-zinc-400 truncate mt-0.5">
                    Get thread recaps
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => router.push("/integrations")}
                className="relative text-left p-3.5 rounded-xl border border-[#EAECF0] dark:border-[#2A2A32] bg-white dark:bg-[#1A1A20] hover:border-[#6E4AFF] transition flex flex-col justify-between gap-3 min-h-[104px]"
              >
                <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 absolute top-3 right-3" />
                <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-[#24242C] flex items-center justify-center shrink-0">
                  <HardDrive className="w-4 h-4 text-emerald-500" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#111827] dark:text-white truncate">
                    Connect Drive
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-zinc-400 truncate mt-0.5">
                    Search every file
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() =>
                  toast(
                    "Mobile recording works directly in this responsive web app — tap the Capture button below.",
                    "info"
                  )
                }
                className="text-left p-3.5 rounded-xl border border-[#EAECF0] dark:border-[#2A2A32] bg-white dark:bg-[#1A1A20] hover:border-[#6E4AFF] transition flex flex-col justify-between gap-3 min-h-[104px]"
              >
                <div className="w-8 h-8 rounded-lg bg-sky-50 dark:bg-[#24242C] flex items-center justify-center shrink-0">
                  <Smartphone className="w-4 h-4 text-sky-500" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#111827] dark:text-white truncate">
                    Get mobile app
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-zinc-400 truncate mt-0.5">
                    Record in person
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => recentRef.current?.scrollIntoView({ behavior: "smooth" })}
                className="text-left p-3.5 rounded-xl border border-[#EAECF0] dark:border-[#2A2A32] bg-white dark:bg-[#1A1A20] hover:border-[#6E4AFF] transition flex flex-col justify-between gap-3 min-h-[104px]"
              >
                <div className="w-8 h-8 rounded-lg bg-[#F1EFFD] dark:bg-[#23203A] flex items-center justify-center shrink-0">
                  <Video className="w-4 h-4 text-[#6E4AFF]" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#111827] dark:text-white truncate">
                    Recent meetings
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-zinc-400 truncate mt-0.5">
                    {allMeetings.length} meeting{allMeetings.length === 1 ? "" : "s"}
                  </p>
                </div>
              </button>
            </section>

            {/* 3. Recent Meetings Section (Formatted summary preview without raw Markdown) */}
            <section ref={recentRef} className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[var(--text-secondary)]">
                  Recent · {allMeetings.length} meeting{allMeetings.length === 1 ? "" : "s"}
                </span>
                <Link
                  href="/"
                  className="text-xs font-semibold text-[#6E4AFF] hover:underline flex items-center gap-1"
                >
                  Open Notebook <ArrowRight className="w-3 h-3" />
                </Link>
              </div>

              {loadingMeetings ? (
                <div className="space-y-3">
                  {[1, 2].map((i) => (
                    <div
                      key={i}
                      className="h-24 rounded-2xl border border-[var(--border)] bg-[var(--bg-surface)] animate-pulse"
                    />
                  ))}
                </div>
              ) : recentMeetings.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[var(--border)] p-6 text-center space-y-2">
                  <p className="text-xs text-[var(--text-muted)]">No meetings recorded yet.</p>
                  <button
                    type="button"
                    onClick={() => setCaptureSheetOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#6E4AFF] text-white text-xs font-semibold"
                  >
                    <Plus className="w-3.5 h-3.5" /> Capture First Meeting
                  </button>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {recentMeetings.map((m) => (
                    <Link
                      key={m.id}
                      href={`/meetings/${m.id}?from=home`}
                      className="block rounded-xl border border-[#EAECF0] dark:border-[#2A2A32] bg-white dark:bg-[#1A1A20] p-4 hover:border-[#6E4AFF] transition space-y-2"
                    >
                      <div className="flex items-start gap-3">
                        <div
                          className="w-8 h-8 rounded-lg text-white font-bold text-xs flex items-center justify-center shrink-0"
                          style={{ backgroundColor: getMeetingAvatarColor(m.id) }}
                        >
                          {m.host_name.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="text-sm font-semibold text-[#111827] dark:text-white leading-snug">
                            {m.title}
                          </h3>
                          <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
                            {new Date(m.date).toLocaleString(undefined, {
                              weekday: "short",
                              month: "short",
                              day: "numeric",
                              hour: "numeric",
                              minute: "2-digit",
                            })}
                          </p>
                        </div>
                      </div>

                      {m.summary_overview && (
                        <div className="space-y-1.5 text-xs text-slate-600 dark:text-zinc-300">
                          <p className="line-clamp-2 leading-relaxed">
                            {formatSummaryPreview(m.summary_overview)}
                          </p>
                          <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400 dark:text-zinc-500">
                            <span>{m.action_items_count} action items</span>
                            <span>·</span>
                            <span>{m.segments_count} segments</span>
                            {m.tags.slice(0, 2).map((t) => (
                              <span
                                key={t.id}
                                className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-[#24242C] text-[10px] text-slate-600 dark:text-zinc-300"
                              >
                                {t.name}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </Link>
                  ))}
                </div>
              )}
            </section>

            {/* 4. Personal Assistant Section Positioned Below (matching reference) */}
            <section className="rounded-2xl border border-[#EAECF0] dark:border-[#2A2A32] bg-gradient-to-br from-[#F6F4FF] via-white to-white dark:from-[#1D1830] dark:via-[#1A1A20] dark:to-[#1A1A20] p-4 space-y-3 pb-5 mb-12 md:mb-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-[#6E4AFF]" />
                  <h2 className="text-sm font-semibold text-[#111827] dark:text-white">
                    Personal Assistant
                  </h2>
                  <button
                    type="button"
                    onClick={() =>
                      toast(
                        "Personal Assistant summarizes your local SQLite meetings, tasks, and schedule.",
                        "info"
                      )
                    }
                    aria-label="Personal Assistant info"
                    className="text-slate-400 hover:text-[#111827] dark:hover:text-white"
                  >
                    <Info className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setManageOpen(true)}
                    aria-label="Manage Personal Assistant"
                    className="p-1.5 rounded-lg text-slate-500 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-[#24242C] transition"
                  >
                    <Settings className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={prefs.enabled}
                    aria-label="Toggle Personal Assistant"
                    onClick={() => handlePrefsChange({ ...prefs, enabled: !prefs.enabled })}
                    className={`w-10 h-6 rounded-full p-0.5 flex items-center transition ${
                      prefs.enabled
                        ? "bg-[#111827] dark:bg-[#6E4AFF] justify-end"
                        : "bg-slate-300 dark:bg-zinc-700 justify-start"
                    }`}
                  >
                    <span className="w-5 h-5 rounded-full bg-white shadow" />
                  </button>
                </div>
              </div>

              {prefs.enabled && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {prefs.dailyBrief && (
                    <button
                      type="button"
                      onClick={() => setDailyBriefOpen(true)}
                      className="text-left rounded-xl p-3.5 bg-[#FDF2F8] dark:bg-[#2A1924] border border-[#FBCFE8]/60 dark:border-[#4A253D] hover:shadow-sm transition space-y-1.5"
                    >
                      <Radio className="w-4 h-4 text-[#EC4899]" />
                      <div className="text-sm font-semibold text-[#111827] dark:text-white">
                        Daily Brief
                      </div>
                      <div className="flex items-center justify-between text-xs text-slate-600 dark:text-zinc-300">
                        <span>
                          {allMeetings.length} meeting{allMeetings.length === 1 ? "" : "s"}
                        </span>
                        <Play className="w-3 h-3 text-[#EC4899] fill-[#EC4899]" />
                      </div>
                    </button>
                  )}

                  {prefs.meetingPrep && (
                    <button
                      type="button"
                      onClick={() => setMeetingPrepOpen(true)}
                      className="text-left rounded-xl p-3.5 bg-[#ECFEFF] dark:bg-[#13292D] border border-[#A5F3FC]/60 dark:border-[#1E444B] hover:shadow-sm transition space-y-1.5"
                    >
                      <Calendar className="w-4 h-4 text-[#06B6D4]" />
                      <div className="text-sm font-semibold text-[#111827] dark:text-white">
                        Meeting Prep
                      </div>
                      <div className="text-xs text-slate-600 dark:text-zinc-300">
                        {upcomingCount} Upcoming
                      </div>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setTasksOpen(true)}
                    className="text-left rounded-xl p-3.5 bg-[#FFF7ED] dark:bg-[#2D2016] border border-[#FED7AA]/60 dark:border-[#4B321F] hover:shadow-sm transition space-y-1.5"
                  >
                    <ListChecks className="w-4 h-4 text-[#F97316]" />
                    <div className="text-sm font-semibold text-[#111827] dark:text-white">
                      Tasks
                    </div>
                    <div className="text-xs text-slate-600 dark:text-zinc-300">
                      {pendingTasksCount} Task{pendingTasksCount === 1 ? "" : "s"}
                    </div>
                  </button>
                </div>
              )}
            </section>
          </div>
        </div>
      </div>

      {/* Floating AskFred Button on Mobile */}
      <button
        type="button"
        onClick={() => router.push("/ai-skills")}
        aria-label="Open AskFred AI Assistant"
        className="md:hidden fixed right-4 bottom-20 z-30 w-12 h-12 rounded-2xl bg-[#F1EFFD] dark:bg-[#23203A] border border-[#6E4AFF]/30 text-[#6E4AFF] dark:text-[#9F8CFF] shadow-lg flex items-center justify-center hover:scale-105 transition"
      >
        <Bot className="w-6 h-6" />
      </button>

      {/* Mobile Hamburger Workspace Drawer */}
      {menuOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 md:hidden flex"
          onClick={() => setMenuOpen(false)}
        >
          <div
            className="w-72 max-w-[82vw] h-full bg-[var(--bg-surface)] border-r border-[var(--border)] p-4 flex flex-col justify-between"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Link
                  href="/profile?from=%2Fhome"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-2.5"
                >
                  <div className="w-9 h-9 rounded-lg bg-[#EC4899] text-white font-bold text-sm flex items-center justify-center">
                    R
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[var(--text-primary)]">Richa Kadian</p>
                    <p className="text-[11px] text-[var(--text-muted)]">richa@acme.io</p>
                  </div>
                </Link>
                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  aria-label="Close menu"
                  className="p-1.5 rounded-lg text-[var(--text-muted)]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-1 text-sm">
                <Link
                  href="/profile?from=%2Fhome"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-[var(--bg-muted)]"
                >
                  <User className="w-4 h-4 text-[var(--text-muted)]" />
                  Profile
                </Link>
                <Link
                  href="/ai-skills"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-[var(--bg-muted)]"
                >
                  <Sparkles className="w-4 h-4 text-[#6E4AFF]" />
                  AI Skills &amp; AskFred
                </Link>
                <Link
                  href="/"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-[var(--bg-muted)]"
                >
                  <Video className="w-4 h-4 text-[var(--text-muted)]" />
                  Notebook
                </Link>
                <Link
                  href="/integrations"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-[var(--bg-muted)]"
                >
                  <Layers className="w-4 h-4 text-[var(--text-muted)]" />
                  Integrations
                </Link>
                <Link
                  href="/settings"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-[var(--bg-muted)]"
                >
                  <Settings className="w-4 h-4 text-[var(--text-muted)]" />
                  Settings
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      <CaptureSheet
        open={captureSheetOpen}
        onClose={() => setCaptureSheetOpen(false)}
        onSelectCaptureTab={(selectedTab) => {
          setCaptureSheetOpen(false);
          setCaptureTab(selectedTab);
          setCreateOpen(true);
        }}
        onScheduleMeeting={() => {
          setCaptureSheetOpen(false);
          router.push("/calendar?schedule=1");
        }}
      />

      <CreateMeetingModal
        open={createOpen}
        initialTab={captureTab}
        onClose={() => setCreateOpen(false)}
        onCreated={(meeting) => {
          refreshHomeData();
          router.push(`/meetings/${meeting.id}?from=home`);
        }}
      />

      <ManagePersonalAssistantSheet
        open={manageOpen}
        prefs={prefs}
        onSave={handlePrefsChange}
        onClose={() => setManageOpen(false)}
      />

      <TasksDrawer
        open={tasksOpen}
        onClose={() => setTasksOpen(false)}
        onTasksChanged={refreshHomeData}
      />

      <DailyBriefDrawer
        open={dailyBriefOpen}
        meetings={allMeetings}
        onClose={() => setDailyBriefOpen(false)}
      />

      <MeetingPrepDrawer
        open={meetingPrepOpen}
        scheduled={scheduledMeetings}
        recentMeetings={allMeetings}
        onClose={() => setMeetingPrepOpen(false)}
      />
    </AppShell>
  );
}
