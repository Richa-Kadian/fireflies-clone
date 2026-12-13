"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUp,
  ChevronDown,
  Lock,
  Pencil,
  Play,
  Radio,
  Sparkles,
  X,
} from "lucide-react";
import AppShell from "@/components/AppShell";
import HomeSidebar from "@/components/HomeSidebar";
import { useToast } from "@/components/ToastContext";
import { api } from "@/lib/api";
import { formatMeetingDate } from "@/lib/format";
import type {
  ChatConversationSummary,
  DailyBriefConfig,
  MeetingListItem,
} from "@/lib/types";

type DatePeriod = "today" | "yesterday" | "last7" | "all";

function isSameLocalDay(dateIso: string, target: Date): boolean {
  const d = new Date(dateIso);
  if (Number.isNaN(d.getTime())) return false;
  return (
    d.getFullYear() === target.getFullYear() &&
    d.getMonth() === target.getMonth() &&
    d.getDate() === target.getDate()
  );
}

function formatSummaryLine(raw?: string | null): string {
  if (!raw) return "";
  return raw
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/\*\*(.*?)\*\*/g, "$1")
    .replace(/\*(.*?)\*/g, "$1")
    .replace(/\n+/g, " ")
    .trim();
}

export default function DailyBriefPage() {
  const { toast } = useToast();

  const [meetings, setMeetings] = useState<MeetingListItem[]>([]);
  const [chats, setChats] = useState<ChatConversationSummary[]>([]);
  const [loading, setLoading] = useState(true);

  const [period, setPeriod] = useState<DatePeriod>("today");
  const [nowDate, setNowDate] = useState<Date | null>(null);
  const [periodMenuOpen, setPeriodMenuOpen] = useState(false);

  const [question, setQuestion] = useState("");
  const [asking, setAsking] = useState(false);
  const [briefAnswer, setBriefAnswer] = useState<string | null>(null);

  // Configuration modal state
  const [configOpen, setConfigOpen] = useState(false);
  const [config, setConfig] = useState<DailyBriefConfig | null>(null);
  const [configTab, setConfigTab] = useState<"setup" | "send">("setup");
  const [editingSetup, setEditingSetup] = useState(false);
  const [savingConfig, setSavingConfig] = useState(false);
  const [showScheduleTip, setShowScheduleTip] = useState(true);
  const [previewText, setPreviewText] = useState<string | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);

  const loadData = useCallback(() => {
    setLoading(true);
    Promise.all([
      api.listMeetings({ sort: "newest" }).catch(() => [] as MeetingListItem[]),
      api.listChats().catch(() => [] as ChatConversationSummary[]),
      api.getDailyBriefConfig().catch(() => null),
    ])
      .then(([mList, cList, cfg]) => {
        setMeetings(mList);
        setChats(cList);
        if (cfg) setConfig(cfg);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    queueMicrotask(() => {
      setNowDate(new Date());
      if (localStorage.getItem("ff_hide_schedule_tip") === "1") {
        setShowScheduleTip(false);
      }
      loadData();
    });
  }, [loadData]);

  // Timezone-aware filtering against the user's local calendar date
  const filteredMeetings = useMemo(() => {
    if (!nowDate) return [];
    if (period === "today") {
      return meetings.filter((m) => isSameLocalDay(m.date, nowDate));
    }
    if (period === "yesterday") {
      const y = new Date(nowDate);
      y.setDate(nowDate.getDate() - 1);
      return meetings.filter((m) => isSameLocalDay(m.date, y));
    }
    if (period === "last7") {
      const cutoff = new Date(nowDate);
      cutoff.setDate(nowDate.getDate() - 7);
      return meetings.filter((m) => new Date(m.date) >= cutoff);
    }
    return meetings;
  }, [meetings, period, nowDate]);

  const periodLabels: Record<DatePeriod, string> = {
    today: "Today",
    yesterday: "Yesterday",
    last7: "Last 7 days",
    all: "All recent",
  };

  const handleAskBrief = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = question.trim();
    if (!q || asking) return;
    setAsking(true);
    setQuestion("");
    try {
      if (filteredMeetings.length === 0) {
        setBriefAnswer(
          `There are no meetings recorded for "${periodLabels[period]}". Switch the date dropdown (for example, Yesterday or Last 7 days) or record/upload a meeting first.`
        );
      } else {
        const usable =
          filteredMeetings.find((m) => m.segments_count > 0) || filteredMeetings[0];
        const res = await api.askFred(usable.id, q);
        setBriefAnswer(res.answer);
      }
    } catch {
      toast("Unable to query Daily Brief right now.", "error");
    } finally {
      setAsking(false);
    }
  };

  const handleSaveConfig = async (patch: Partial<DailyBriefConfig>, closeAfter = false) => {
    setSavingConfig(true);
    try {
      const updated = await api.updateDailyBriefConfig(patch);
      setConfig(updated);
      if (closeAfter) {
        setEditingSetup(false);
        setConfigOpen(false);
        toast("Daily Brief configuration saved.", "success");
      }
    } catch {
      toast("Failed to save Daily Brief configuration.", "error");
    } finally {
      setSavingConfig(false);
    }
  };

  const handlePreviewNotes = async () => {
    setPreviewLoading(true);
    try {
      const sourceList = filteredMeetings.length > 0 ? filteredMeetings : meetings.slice(0, 3);
      if (sourceList.length === 0) {
        setPreviewText("No meetings available to preview yet. Record or upload a meeting first.");
        return;
      }
      const lines = sourceList.slice(0, 3).map((m) => {
        const overview = formatSummaryLine(m.summary_overview) || "Summary pending";
        const openTasks = Math.max(0, m.action_items_count - m.completed_action_items_count);
        return `• ${m.title} (${formatMeetingDate(m.date)})\n  ${overview.slice(0, 150)}${
          overview.length > 150 ? "..." : ""
        }\n  Action items: ${openTasks} open / ${m.action_items_count} total`;
      });
      setPreviewText(
        `Preview (${periodLabels[period]} · ${sourceList.length} meeting${
          sourceList.length === 1 ? "" : "s"
        }):\n\n${lines.join("\n\n")}`
      );
    } finally {
      setPreviewLoading(false);
    }
  };

  const totalOpenTasks = filteredMeetings.reduce(
    (acc, m) => acc + Math.max(0, m.action_items_count - m.completed_action_items_count),
    0
  );

  return (
    <AppShell pageTitle="Daily Brief" compactRail homeHeader hideMobileHeader>
      <div className="flex-1 flex min-h-0 bg-white dark:bg-[#111114] relative">
        <HomeSidebar chats={chats} activeSection="daily_brief" />

        <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
          <div className="flex-1 overflow-y-auto px-4 sm:px-8 pt-5 pb-6 flex flex-col">
            <div className="max-w-3xl w-full mx-auto flex-1 flex flex-col space-y-6">
              {/* Centered Daily Brief Badge */}
              <div className="flex justify-center pt-1">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-[#E5E7EB] dark:border-[#27272C] bg-white dark:bg-[#1B1B20] text-xs font-medium text-[#111827] dark:text-zinc-100">
                  <span className="w-4 h-4 rounded-full bg-gradient-to-br from-[#3B82F6] to-[#8B5CF6] flex items-center justify-center">
                    <Radio className="w-2.5 h-2.5 text-white" />
                  </span>
                  <span>Daily Brief</span>
                </div>
              </div>

              {/* Header Row: Gradient Icon + Heading + Date Dropdown + Edit Pencil */}
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#3B82F6] to-[#8B5CF6] text-white flex items-center justify-center shrink-0 shadow-sm">
                    <Radio className="w-5 h-5" />
                  </div>
                  <div>
                    <h1 className="text-base font-semibold text-[#111827] dark:text-white">
                      Daily Brief
                    </h1>
                    <div className="relative flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setPeriodMenuOpen((o) => !o)}
                        aria-expanded={periodMenuOpen}
                        className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-zinc-400 hover:text-[#111827] dark:hover:text-white transition"
                      >
                        <span>{periodLabels[period]}</span>
                        <ChevronDown className="w-3 h-3" />
                      </button>
                      {filteredMeetings.length > 0 && (
                        <span className="text-xs text-slate-400 dark:text-zinc-500">
                          · {filteredMeetings.length} meeting
                          {filteredMeetings.length === 1 ? "" : "s"}
                        </span>
                      )}

                      {periodMenuOpen && (
                        <div className="absolute left-0 top-6 w-40 rounded-xl border border-[#EAECF0] dark:border-[#2A2A30] bg-white dark:bg-[#1A1A1F] shadow-xl p-1 z-30">
                          {(Object.keys(periodLabels) as DatePeriod[]).map((key) => (
                            <button
                              key={key}
                              type="button"
                              onClick={() => {
                                setPeriod(key);
                                setPeriodMenuOpen(false);
                                setBriefAnswer(null);
                              }}
                              className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs transition ${
                                period === key
                                  ? "bg-slate-100 dark:bg-[#25252C] font-semibold text-[#111827] dark:text-white"
                                  : "text-slate-600 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-[#222228]"
                              }`}
                            >
                              {periodLabels[key]}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setConfigOpen(true)}
                  aria-label="Edit Daily Brief configuration"
                  title="Configure Daily Brief"
                  className="p-2 rounded-lg border border-[#EAECF0] dark:border-[#27272C] bg-white dark:bg-[#18181C] text-slate-500 dark:text-zinc-400 hover:text-[#111827] dark:hover:text-white hover:border-[#6E4AFF] transition"
                >
                  <Pencil className="w-4 h-4" />
                </button>
              </div>

              {/* Body: Loading / Empty State ("No daily brief yet") / Populated Recap */}
              {loading ? (
                <div className="space-y-3">
                  <div className="h-24 rounded-xl bg-slate-100 dark:bg-[#1A1A1F] animate-pulse" />
                  <div className="h-24 rounded-xl bg-slate-100 dark:bg-[#1A1A1F] animate-pulse" />
                </div>
              ) : filteredMeetings.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center py-12 text-center space-y-4">
                  <div className="w-11 h-11 rounded-xl bg-[#F3F4F6] dark:bg-[#181822] border border-[#E5E7EB] dark:border-[#262636] flex items-center justify-center">
                    <Sparkles className="w-5 h-5 text-[#6E4AFF]" />
                  </div>
                  <div className="space-y-1.5">
                    <h2 className="text-base font-semibold text-[#111827] dark:text-white">
                      No daily brief yet
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-zinc-400">
                      Connect Slack and email for context beyond meetings
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() =>
                        toast("Slack OAuth integration is a demo placeholder.", "info")
                      }
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#E5E7EB] dark:border-[#2A2A30] bg-white dark:bg-[#1B1B20] hover:border-[#6E4AFF] text-xs font-medium text-[#111827] dark:text-zinc-100 transition"
                    >
                      <svg viewBox="0 0 24 24" className="w-4 h-4" aria-hidden="true">
                        <path fill="#E01E5A" d="M6.5 14a1.5 1.5 0 1 1-1.5-1.5h1.5V14zm.75 0a1.5 1.5 0 1 1 3 0v3.75a1.5 1.5 0 1 1-3 0V14z" />
                        <path fill="#36C5F0" d="M10 6.5A1.5 1.5 0 1 1 11.5 5v1.5H10zm0 .75a1.5 1.5 0 1 1 0 3H6.25a1.5 1.5 0 1 1 0-3H10z" />
                        <path fill="#2EB67D" d="M17.5 10a1.5 1.5 0 1 1 1.5 1.5h-1.5V10zm-.75 0a1.5 1.5 0 1 1-3 0V6.25a1.5 1.5 0 1 1 3 0V10z" />
                        <path fill="#ECB22E" d="M14 17.5a1.5 1.5 0 1 1-1.5 1.5v-1.5H14zm0-.75a1.5 1.5 0 1 1 0-3h3.75a1.5 1.5 0 1 1 0 3H14z" />
                      </svg>
                      <span>Connect Slack</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        toast("Gmail OAuth integration is a demo placeholder.", "info")
                      }
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#E5E7EB] dark:border-[#2A2A30] bg-white dark:bg-[#1B1B20] hover:border-[#6E4AFF] text-xs font-medium text-[#111827] dark:text-zinc-100 transition"
                    >
                      <svg viewBox="0 0 24 24" className="w-4 h-4" aria-hidden="true">
                        <path fill="#4285F4" d="M3 7.5V18a1.5 1.5 0 0 0 1.5 1.5H7V11L3 7.5z" />
                        <path fill="#34A853" d="M21 7.5V18a1.5 1.5 0 0 1-1.5 1.5H17V11l4-3.5z" />
                        <path fill="#FBBC05" d="M17 11V6.2L21 7.5 17 11z" />
                        <path fill="#EA4335" d="M7 11V6.2L12 10l5-3.8V11l-5 3.8L7 11z" />
                        <path fill="#C5221F" d="M3 7.5 7 6.2V11L3 7.5z" />
                      </svg>
                      <span>Connect Gmail</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Consolidated Daily Recap Card */}
                  <div className="rounded-xl border border-[#EAECF0] dark:border-[#27272C] bg-[#F9FAFB] dark:bg-[#16161A] p-4 space-y-2">
                    <div className="flex items-center justify-between text-xs font-semibold text-[#111827] dark:text-white">
                      <span>Consolidated Recap ({periodLabels[period]})</span>
                      <span className="text-slate-500 dark:text-zinc-400 font-normal">
                        {totalOpenTasks} open action item{totalOpenTasks === 1 ? "" : "s"}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-zinc-300 leading-relaxed">
                      Synthesized from {filteredMeetings.length} recorded meeting
                      {filteredMeetings.length === 1 ? "" : "s"} in this timeframe. Click any
                      meeting below to open its full transcript, action items, and notes.
                    </p>
                  </div>

                  {/* Source Meetings List */}
                  <div className="space-y-2.5">
                    {filteredMeetings.map((m) => (
                      <Link
                        key={m.id}
                        href={`/meetings/${m.id}?from=daily-brief`}
                        className="block rounded-xl border border-[#EAECF0] dark:border-[#27272C] bg-white dark:bg-[#16161A] hover:border-[#6E4AFF] p-4 transition space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-[#111827] dark:text-white truncate">
                            {m.title}
                          </span>
                          <span className="text-slate-400 shrink-0">
                            {formatMeetingDate(m.date)}
                          </span>
                        </div>
                        {m.summary_overview && (
                          <p className="text-xs text-slate-600 dark:text-zinc-300 line-clamp-2">
                            {formatSummaryLine(m.summary_overview)}
                          </p>
                        )}
                        <div className="flex items-center gap-3 text-[11px] text-slate-400 pt-0.5">
                          <span>
                            {m.action_items_count} action item
                            {m.action_items_count === 1 ? "" : "s"}
                          </span>
                          <span>·</span>
                          <span>{m.segments_count} transcript segments</span>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {briefAnswer && (
                <div className="rounded-xl border border-[#6E4AFF]/40 bg-[#F1EFFD]/50 dark:bg-[#1F1B2E] p-3.5 text-xs text-[#111827] dark:text-zinc-100 whitespace-pre-line">
                  {briefAnswer}
                </div>
              )}
            </div>
          </div>

          {/* Bottom "Ask about this brief" input with clearance for floating Get Started / Help */}
          <div className="px-4 sm:px-8 pb-4 pt-2 shrink-0">
            <div className="max-w-3xl mx-auto sm:pr-44">
              <form
                onSubmit={handleAskBrief}
                className="rounded-xl border border-[#E5E7EB] dark:border-[#2A2A30] bg-white dark:bg-[#16161A] px-3.5 py-2.5 flex items-center gap-2 focus-within:border-[#6E4AFF]/70 transition"
              >
                <input
                  type="text"
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="Ask about this brief"
                  className="flex-1 bg-transparent text-sm text-[#111827] dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!question.trim() || asking}
                  aria-label="Ask about this brief"
                  className="w-8 h-8 rounded-lg bg-[#6E4AFF] hover:bg-[#5B45F8] disabled:opacity-40 text-white flex items-center justify-center transition shrink-0"
                >
                  <ArrowUp className="w-4 h-4" />
                </button>
              </form>
            </div>
          </div>
        </div>

        {/* Floating Get Started & Help buttons */}
        <div className="hidden sm:flex items-center gap-2.5 fixed bottom-4 right-5 z-20">
          <Link
            href="/ai-skills"
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-[#E5E7EB] dark:border-[#2A2A32] bg-white dark:bg-[#18181D] text-xs font-medium text-[#111827] dark:text-zinc-200 shadow-lg hover:border-[#6E4AFF] transition"
          >
            <span className="w-3.5 h-3.5 rounded-full border-2 border-[#6E4AFF]/40 border-t-[#6E4AFF]" />
            <span>Get started · {Math.min(7, meetings.length)}/7</span>
          </Link>
          <Link
            href="/settings"
            title="Help & Settings"
            aria-label="Help and settings"
            className="w-9 h-9 rounded-full bg-[#E9E4FF] hover:bg-[#DDD5FF] text-[#111827] font-semibold text-sm flex items-center justify-center shadow-lg transition"
          >
            ?
          </Link>
        </div>
      </div>

      {/* Two-Panel Daily Brief Configuration Modal */}
      {configOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          onClick={() => setConfigOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Daily Brief configuration"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl rounded-2xl border border-[#EAECF0] dark:border-[#27272C] bg-white dark:bg-[#16161A] shadow-2xl overflow-hidden grid grid-cols-1 md:grid-cols-2 max-h-[90vh]"
          >
            {/* Left Configuration Panel */}
            <div className="p-6 border-b md:border-b-0 md:border-r border-[#EAECF0] dark:border-[#27272C] flex flex-col justify-between space-y-5 overflow-y-auto">
              <div className="space-y-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#3B82F6] to-[#8B5CF6] text-white flex items-center justify-center shrink-0">
                      <Sparkles className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="text-base font-semibold text-[#111827] dark:text-white">
                        Daily Brief
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-zinc-400">Productivity</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-zinc-400">
                      <Lock className="w-3 h-3" /> Only me
                    </span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={config?.enabled ?? true}
                      onClick={() => handleSaveConfig({ enabled: !(config?.enabled ?? true) })}
                      className={`w-10 h-5 rounded-full transition flex items-center px-0.5 ${
                        (config?.enabled ?? true)
                          ? "bg-[#6E4AFF] justify-end"
                          : "bg-slate-300 dark:bg-zinc-700 justify-start"
                      }`}
                    >
                      <span className="w-4 h-4 rounded-full bg-white shadow" />
                    </button>
                  </div>
                </div>

                <div className="space-y-1">
                  <p className="text-xs font-semibold text-[#111827] dark:text-white">About</p>
                  <p className="text-xs text-slate-500 dark:text-zinc-400 leading-relaxed">
                    Executive summary: your action items, notable mentions, and blockers from your
                    meetings.
                  </p>
                </div>

                {/* Setup | Send Output To Tabs */}
                <div className="inline-flex rounded-lg border border-[#E5E7EB] dark:border-[#27272C] bg-[#F9FAFB] dark:bg-[#111114] p-0.5 text-xs font-medium">
                  <button
                    type="button"
                    onClick={() => setConfigTab("setup")}
                    className={`px-3 py-1.5 rounded-md transition ${
                      configTab === "setup"
                        ? "bg-white dark:bg-[#232328] text-[#111827] dark:text-white shadow-2xs"
                        : "text-slate-500 dark:text-zinc-400"
                    }`}
                  >
                    Setup
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfigTab("send")}
                    className={`px-3 py-1.5 rounded-md transition ${
                      configTab === "send"
                        ? "bg-white dark:bg-[#232328] text-[#111827] dark:text-white shadow-2xs"
                        : "text-slate-500 dark:text-zinc-400"
                    }`}
                  >
                    Send Output To
                  </button>
                </div>

                {configTab === "setup" ? (
                  <div className="space-y-3 relative">
                    <p className="text-xs text-slate-500 dark:text-zinc-400">
                      Local demo preference: {config?.frequency || "Daily"} at{" "}
                      {config?.schedule_time || "08:00 AM"} (no background email job runs in this
                      demo)
                    </p>

                    <div className="space-y-2 text-xs">
                      <div className="flex items-center justify-between py-1">
                        <span className="text-slate-500 dark:text-zinc-400">Trigger</span>
                        {editingSetup ? (
                          <select
                            value={config?.trigger_mode || "On schedule"}
                            onChange={(e) =>
                              setConfig((prev) =>
                                prev ? { ...prev, trigger_mode: e.target.value } : prev
                              )
                            }
                            className="px-2 py-1 rounded border border-[#E5E7EB] dark:border-[#2A2A30] bg-white dark:bg-[#1F1F25]"
                          >
                            <option value="On schedule">On schedule</option>
                            <option value="After every meeting">After every meeting</option>
                          </select>
                        ) : (
                          <span className="font-medium text-[#111827] dark:text-zinc-100">
                            {config?.trigger_mode || "On schedule"} · {config?.frequency || "Daily"}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center justify-between py-1">
                        <span className="text-slate-500 dark:text-zinc-400">Time</span>
                        {editingSetup ? (
                          <select
                            value={config?.schedule_time || "08:00 AM"}
                            onChange={(e) =>
                              setConfig((prev) =>
                                prev ? { ...prev, schedule_time: e.target.value } : prev
                              )
                            }
                            className="px-2 py-1 rounded border border-[#E5E7EB] dark:border-[#2A2A30] bg-white dark:bg-[#1F1F25]"
                          >
                            <option value="08:00 AM">08:00 AM</option>
                            <option value="09:00 AM">09:00 AM</option>
                            <option value="05:00 PM">05:00 PM</option>
                          </select>
                        ) : (
                          <span className="font-medium text-[#111827] dark:text-zinc-100">
                            {config?.schedule_time || "08:00 AM"}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center justify-between py-1">
                        <span className="text-slate-500 dark:text-zinc-400">Run on</span>
                        {editingSetup ? (
                          <select
                            value={config?.scope || "My meetings"}
                            onChange={(e) =>
                              setConfig((prev) =>
                                prev ? { ...prev, scope: e.target.value } : prev
                              )
                            }
                            className="px-2 py-1 rounded border border-[#E5E7EB] dark:border-[#2A2A30] bg-white dark:bg-[#1F1F25]"
                          >
                            <option value="My meetings">My meetings</option>
                            <option value="All workspace meetings">All workspace meetings</option>
                          </select>
                        ) : (
                          <span className="font-medium text-[#111827] dark:text-zinc-100">
                            {config?.scope || "My meetings"}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Dismissible Purple "Schedule Apps" Onboarding Tooltip */}
                    {showScheduleTip && (
                      <div className="rounded-xl bg-[#6E4AFF] text-white p-3.5 shadow-xl relative space-y-1">
                        <button
                          type="button"
                          onClick={() => {
                            setShowScheduleTip(false);
                            localStorage.setItem("ff_hide_schedule_tip", "1");
                          }}
                          aria-label="Dismiss Schedule Apps tip"
                          className="absolute top-2.5 right-2.5 text-white/80 hover:text-white"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                        <div className="flex items-center gap-1.5 text-xs font-semibold">
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>Schedule Apps</span>
                        </div>
                        <p className="text-[11px] text-white/90 leading-relaxed pr-4">
                          Choose to run this app after every meeting, on a schedule, or on Slack
                          messages or emails.
                        </p>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-3 text-xs">
                    <p className="text-slate-500 dark:text-zinc-400">
                      Save your preferred output destinations (demo preferences only; external email
                      and Slack delivery are not active).
                    </p>
                    <label className="flex items-center justify-between p-3 rounded-xl border border-[#EAECF0] dark:border-[#27272C] cursor-pointer">
                      <span>Email Daily Brief</span>
                      <input
                        type="checkbox"
                        checked={config?.send_to_email ?? false}
                        onChange={(e) =>
                          setConfig((prev) =>
                            prev ? { ...prev, send_to_email: e.target.checked } : prev
                          )
                        }
                        className="accent-[#6E4AFF]"
                      />
                    </label>
                    <label className="flex items-center justify-between p-3 rounded-xl border border-[#EAECF0] dark:border-[#27272C] cursor-pointer">
                      <span>Send to Slack</span>
                      <input
                        type="checkbox"
                        checked={config?.send_to_slack ?? false}
                        onChange={(e) =>
                          setConfig((prev) =>
                            prev ? { ...prev, send_to_slack: e.target.checked } : prev
                          )
                        }
                        className="accent-[#6E4AFF]"
                      />
                    </label>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#EAECF0] dark:border-[#27272C]">
                <button
                  type="button"
                  onClick={() => setEditingSetup((e) => !e)}
                  className="px-3.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-[#222228] transition"
                >
                  {editingSetup ? "Cancel Edit" : "Edit"}
                </button>
                <button
                  type="button"
                  disabled={savingConfig}
                  onClick={() =>
                    handleSaveConfig(
                      config
                        ? {
                            enabled: config.enabled,
                            trigger_mode: config.trigger_mode,
                            frequency: config.frequency,
                            schedule_time: config.schedule_time,
                            scope: config.scope,
                            send_to_email: config.send_to_email,
                            send_to_slack: config.send_to_slack,
                          }
                        : {},
                      true
                    )
                  }
                  className="px-4 py-1.5 rounded-lg bg-[#6E4AFF] hover:bg-[#5B45F8] text-white text-xs font-semibold transition"
                >
                  {savingConfig ? "Saving..." : "Done"}
                </button>
              </div>
            </div>

            {/* Right Preview Panel */}
            <div className="p-6 bg-[#F9FAFB] dark:bg-[#131317] flex flex-col relative overflow-y-auto">
              <button
                type="button"
                onClick={() => setConfigOpen(false)}
                aria-label="Close Daily Brief configuration"
                className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white transition"
              >
                <X className="w-4 h-4" />
              </button>

              {previewText ? (
                <div className="flex-1 flex flex-col justify-between space-y-4 pt-4">
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-[#111827] dark:text-white">
                      Generated Brief Preview
                    </p>
                    <div className="rounded-xl border border-[#EAECF0] dark:border-[#27272C] bg-white dark:bg-[#18181D] p-3.5 text-xs text-slate-700 dark:text-zinc-200 whitespace-pre-line leading-relaxed max-h-72 overflow-y-auto">
                      {previewText}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handlePreviewNotes}
                    disabled={previewLoading}
                    className="self-start inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E5E7EB] dark:border-[#2A2A30] bg-white dark:bg-[#1B1B20] text-xs font-medium hover:border-[#6E4AFF] transition"
                  >
                    <Play className="w-3 h-3" />
                    Refresh Preview
                  </button>
                </div>
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center text-center space-y-3 py-10">
                  <Sparkles className="w-5 h-5 text-slate-400" />
                  <div className="space-y-1">
                    <h3 className="text-sm font-semibold text-[#111827] dark:text-white">
                      Preview your app output
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-zinc-400 max-w-xs">
                      Refine your instructions based on the output.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handlePreviewNotes}
                    disabled={previewLoading}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E5E7EB] dark:border-[#2A2A30] bg-white dark:bg-[#1B1B20] hover:border-[#6E4AFF] text-xs font-medium text-[#111827] dark:text-zinc-100 transition"
                  >
                    <Play className="w-3 h-3" />
                    <span>{previewLoading ? "Generating..." : "Preview Notes"}</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
