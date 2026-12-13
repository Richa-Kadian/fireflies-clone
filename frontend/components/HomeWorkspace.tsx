"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ArrowUp,
  Bot,
  Calendar,
  CalendarPlus,
  CheckCircle2,
  ChevronDown,
  Circle,
  ExternalLink,
  Hash,
  Layers,
  ListChecks,
  Mail,
  Mic,
  Paperclip,
  Plus,
  Radio,
  Send,
  Sparkles,
  Upload,
  Video,
} from "lucide-react";
import { api } from "@/lib/api";
import { formatMeetingDate, formatTimestamp } from "@/lib/format";
import type { ActionItem, GlobalSearchHit, MeetingListItem, ScheduledMeeting } from "@/lib/types";
import type { CaptureTab } from "./CreateMeetingModal";
import { useToast } from "./ToastContext";

export type HomeSection =
  | "chat"
  | "daily_brief"
  | "meeting_prep"
  | "scheduler"
  | "tasks"
  | "email"
  | "slack"
  | "fred_bots";

interface TaskWithMeeting {
  item: ActionItem;
  meetingId: number;
  meetingTitle: string;
}

const DRAFT_WORDS = [
  "Hi",
  "Max,",
  "We've",
  "shared",
  "your",
  "feedback",
  "with",
  "the",
  "product",
  "team",
  "and",
  "scheduled",
  "a",
  "follow-up",
  "for",
  "Thursday.",
];

export function EmailAssistantView({ onConnect }: { onConnect: () => void }) {
  const [slide, setSlide] = useState<0 | 1>(0);
  const [wordCount, setWordCount] = useState(0);

  useEffect(() => {
    const cycle = setInterval(() => {
      setSlide((s) => {
        const next = s === 0 ? 1 : 0;
        if (next === 1) setWordCount(0);
        return next;
      });
    }, 4200);
    return () => clearInterval(cycle);
  }, []);

  useEffect(() => {
    if (slide !== 1) return;
    if (wordCount >= DRAFT_WORDS.length) return;
    const t = setTimeout(() => {
      setWordCount((c) => c + 1);
    }, 130);
    return () => clearTimeout(t);
  }, [slide, wordCount]);

  return (
    <div className="flex-1 flex flex-col items-center justify-center px-4 py-10 text-center space-y-6">
      <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-[var(--border)] bg-[var(--bg-surface)] text-xs font-medium text-[var(--text-primary)]">
        <Mail className="w-3.5 h-3.5 text-rose-500" />
        <span>Email Assistant</span>
      </div>

      {/* Animated Sliding Card Container */}
      <div className="w-full max-w-sm overflow-hidden">
        <div
          className="flex transition-transform duration-500 ease-in-out"
          style={{ transform: `translateX(-${slide * 100}%)` }}
        >
          {/* Slide 1: Auto Label */}
          <div className="w-full shrink-0 px-1 space-y-3">
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-surface)] p-4 text-left space-y-2.5 shadow-sm">
              <p className="text-[11px] font-semibold text-[var(--text-muted)]">Inbox</p>
              <div className="flex items-center justify-between gap-2 text-xs py-1">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-semibold text-[var(--text-primary)]">Stripe</span>
                  <span className="text-[var(--text-muted)] truncate">Failed Billing</span>
                </div>
                <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-500 text-[10px] font-semibold shrink-0">
                  Critical
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 text-xs py-1">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-semibold text-[var(--text-primary)]">Janice</span>
                  <span className="text-[var(--text-muted)] truncate">Share contract</span>
                </div>
                <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-500 text-[10px] font-semibold shrink-0">
                  Task
                </span>
              </div>
              <div className="h-2.5 w-3/4 rounded bg-[var(--bg-muted)] animate-pulse" />
            </div>
            <p className="text-xs font-medium text-[var(--text-muted)]">Auto Label</p>
          </div>

          {/* Slide 2: Auto Draft with word-by-word animation */}
          <div className="w-full shrink-0 px-1 space-y-3">
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-surface)] p-4 text-left space-y-3 shadow-sm min-h-[138px] flex flex-col justify-between">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                  <Mail className="w-3.5 h-3.5 text-rose-500" />
                  <span>janice@acme.com</span>
                </div>
                <p className="text-xs leading-relaxed text-[var(--text-primary)] min-h-[40px]">
                  <span className="bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 px-1 rounded">
                    {DRAFT_WORDS.slice(0, wordCount).join(" ")}
                  </span>
                  <span className="inline-block w-1.5 h-3.5 bg-[#6E4AFF] ml-0.5 animate-pulse align-middle" />
                </p>
              </div>
              <div>
                <span className="inline-flex items-center px-3 py-1 rounded-lg bg-[#2563EB] text-white text-[11px] font-semibold">
                  Send
                </span>
              </div>
            </div>
            <p className="text-xs font-medium text-[var(--text-muted)]">Auto Draft</p>
          </div>
        </div>
      </div>

      <div className="space-y-1.5 max-w-md">
        <h2 className="text-base font-bold text-[var(--text-primary)]">
          Your inbox, sorted before your first coffee.
        </h2>
        <p className="text-xs text-[var(--text-muted)] leading-relaxed">
          Email Assistant triages your emails, drafts replies, and suggests follow-ups. You review
          and send.
        </p>
      </div>

      <button
        type="button"
        onClick={onConnect}
        className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#6E4AFF] hover:bg-[#5B45F8] text-white text-xs font-semibold transition"
      >
        <span>Connect Inbox</span>
        <ArrowRight className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

export function SlackAssistantView({
  onConnect,
  onManage,
}: {
  onConnect: () => void;
  onManage: () => void;
}) {
  return (
    <div className="flex-1 flex flex-col items-center justify-center px-4 py-10 text-center space-y-6">
      <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-[var(--border)] bg-[var(--bg-surface)] text-xs font-medium text-[var(--text-primary)]">
        <Hash className="w-3.5 h-3.5 text-[#E01E5A]" />
        <span>Slack Assistant</span>
      </div>

      <div className="w-full max-w-sm rounded-2xl border border-[var(--border)] bg-[var(--bg-surface)] p-4 text-left space-y-3 shadow-sm">
        <div className="text-xs space-y-2">
          <div>
            <span className="font-semibold text-[var(--text-primary)]">Sam</span>{" "}
            <span className="text-[#38BDF8]">@Fireflies</span>{" "}
            <span className="text-[var(--text-secondary)]">summarize the conversation</span>
          </div>
          <div className="pl-2 border-l-2 border-[#6E4AFF] space-y-1">
            <p className="font-semibold text-[var(--text-primary)]">Fireflies</p>
            <p className="text-[11px] text-[var(--text-secondary)]">Summary of the thread</p>
            <p className="text-[11px] text-[var(--text-muted)]">
              • Sam confirmed the Q3 timeline
            </p>
            <div className="h-2 w-4/5 rounded bg-[var(--bg-muted)]" />
          </div>
        </div>
        <div className="flex items-center justify-between rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] px-2.5 py-1.5 text-[11px]">
          <span>
            <span className="text-[#38BDF8]">@Fireflies</span> Recap this thread
          </span>
          <span className="w-5 h-5 rounded bg-emerald-600 text-white flex items-center justify-center">
            <Send className="w-3 h-3" />
          </span>
        </div>
      </div>

      <div className="space-y-1.5 max-w-md">
        <h2 className="text-base font-bold text-[var(--text-primary)]">
          Bring Fireflies into Slack
        </h2>
        <p className="text-xs text-[var(--text-muted)]">
          Tag @Fireflies. Get answers, summaries, and more.
        </p>
      </div>

      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={onConnect}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#6E4AFF] hover:bg-[#5B45F8] text-white text-xs font-semibold transition"
        >
          <span>Connect Slack</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={onManage}
          className="px-4 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-muted)] transition"
        >
          Manage
        </button>
      </div>
    </div>
  );
}

export function FredBotsView({
  meetings,
}: {
  meetings: MeetingListItem[];
}) {
  const router = useRouter();
  const [role, setRole] = useState("Account Executive");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const { toast } = useToast();
  const usableMeeting = meetings.find((m) => m.segments_count > 0) || meetings[0];

  const ask = async (promptText: string) => {
    if (!usableMeeting || loading) return;
    setLoading(true);
    try {
      const res = await api.askFred(usableMeeting.id, promptText);
      setAnswer(res.answer);
    } catch {
      setAnswer("Could not reach AskFred backend.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col justify-between max-w-2xl w-full mx-auto px-4 py-6 space-y-4">
      <div className="space-y-4">
        <div className="flex justify-center">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-[var(--border)] bg-[var(--bg-surface)] text-xs font-medium">
            <Bot className="w-3.5 h-3.5 text-[#6E4AFF]" />
            <span>Fred</span>
          </div>
        </div>

        <div className="space-y-2.5 text-xs">
          <div className="inline-block rounded-2xl bg-[var(--bg-surface)] border border-[var(--border)] px-4 py-2.5 text-[var(--text-primary)]">
            Hi Richa, I&apos;m Fred. Glad to be on your team.
          </div>
          <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border)] px-4 py-3 text-[var(--text-secondary)] leading-relaxed">
            Give me a job and I&apos;ll see it through. I can dig into your meetings, surface
            decisions, and track commitments across your SQLite workspace.
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-surface)] p-4 space-y-3">
          <p className="text-[11px] font-semibold text-[var(--text-muted)]">Start as a role</p>
          <div className="flex flex-wrap gap-1.5">
            {["Account Executive", "Customer Success", "Support", "On-call"].map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRole(r)}
                className={`px-3 py-1 rounded-full text-xs font-medium border transition ${
                  role === r
                    ? "border-[#6E4AFF] bg-[#F1EFFD] dark:bg-[#23203A] text-[#6E4AFF]"
                    : "border-[var(--border)] text-[var(--text-secondary)]"
                }`}
              >
                {r}
              </button>
            ))}
          </div>

          <p className="text-[11px] font-semibold text-[var(--text-muted)] pt-1">
            Suggested for you ({role})
          </p>
          <div className="space-y-2">
            {[
              {
                title: "Open engineering decisions log",
                sub: "Decisions and open questions gathered across meetings",
                q: "What key decisions were made?",
              },
              {
                title: "Track open commitments",
                sub: "Promises and deliverables across meetings and messages",
                q: "What are the action items and commitments?",
              },
              {
                title: "Log recurring product feedback",
                sub: "Themes from bugs and requests raised across channels",
                q: "Summarize the main product feedback and risks.",
              },
            ].map((card) => (
              <button
                key={card.title}
                type="button"
                onClick={() => ask(card.q)}
                className="w-full text-left p-3 rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)]/50 hover:border-[#6E4AFF] transition flex items-center justify-between gap-2"
              >
                <div>
                  <p className="text-xs font-semibold text-[var(--text-primary)]">{card.title}</p>
                  <p className="text-[11px] text-[var(--text-muted)]">{card.sub}</p>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
              </button>
            ))}
          </div>
        </div>

        {answer && (
          <div className="rounded-xl border border-[#6E4AFF]/40 bg-[#F1EFFD]/50 dark:bg-[#23203A]/50 p-3.5 text-xs space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-[#6E4AFF]">Fred Response</span>
              {usableMeeting && (
                <Link
                  href={`/meetings/${usableMeeting.id}?from=bots`}
                  className="text-[11px] text-[#6E4AFF] hover:underline"
                >
                  Open {usableMeeting.title}
                </Link>
              )}
            </div>
            <p className="text-[var(--text-primary)] leading-relaxed">{answer}</p>
          </div>
        )}
      </div>

      <div className="space-y-2">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (question.trim()) {
              ask(question.trim());
              setQuestion("");
            }
          }}
          className="rounded-2xl border border-[#E5E7EB] dark:border-[#2A2A30] bg-white dark:bg-[#16161A] p-3 space-y-2"
        >
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Message Fred"
            className="w-full bg-transparent text-xs text-[#111827] dark:text-zinc-100 placeholder:text-slate-400 focus:outline-none"
          />
          <div className="flex items-center justify-between pt-1">
            <button
              type="button"
              onClick={() => toast("Attach a transcript from Meetings or Capture.", "info")}
              title="Attach context"
              aria-label="Attach context"
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 transition"
            >
              <Paperclip className="w-3.5 h-3.5" />
            </button>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => toast("Voice input is a demo placeholder in Fred Bots.", "info")}
                title="Voice input"
                aria-label="Voice input"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 transition"
              >
                <Mic className="w-3.5 h-3.5" />
              </button>
              <button
                type="submit"
                disabled={!question.trim() || loading}
                aria-label="Send message to Fred"
                className="w-7 h-7 rounded-lg bg-[#6E4AFF] hover:bg-[#5B45F8] disabled:opacity-40 text-white flex items-center justify-center transition"
              >
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </form>
        <div className="flex items-center justify-between px-1 text-[11px] text-slate-400">
          <button
            type="button"
            onClick={() => router.push("/ai-skills")}
            className="hover:text-[#6E4AFF] transition"
          >
            Share Feedback
          </button>
          <span>@ to mention meetings or skills</span>
        </div>
      </div>
    </div>
  );
}

export function TaskManagerView({
  onTasksChanged,
}: {
  onTasksChanged: () => void;
}) {
  const { toast } = useToast();
  const [filter, setFilter] = useState<"mine" | "all">("mine");
  const [tasks, setTasks] = useState<TaskWithMeeting[]>([]);
  const [meetings, setMeetings] = useState<MeetingListItem[]>([]);
  const [newTaskText, setNewTaskText] = useState("");
  const [loading, setLoading] = useState(true);

  const loadTasks = () => {
    setLoading(true);
    api
      .listMeetings({ sort: "newest" })
      .then(async (list) => {
        setMeetings(list);
        const withItems = list.filter((m) => m.action_items_count > 0);
        const details = await Promise.all(
          withItems.map((m) => api.getMeeting(m.id).catch(() => null))
        );
        const collected: TaskWithMeeting[] = [];
        for (const d of details) {
          if (!d) continue;
          for (const item of d.action_items) {
            collected.push({ item, meetingId: d.id, meetingTitle: d.title });
          }
        }
        setTasks(collected);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    queueMicrotask(() => loadTasks());
  }, []);

  const toggleTask = async (entry: TaskWithMeeting) => {
    try {
      const updated = await api.updateActionItem(entry.item.id, {
        is_completed: !entry.item.is_completed,
      });
      setTasks((prev) =>
        prev.map((t) => (t.item.id === entry.item.id ? { ...t, item: updated } : t))
      );
      onTasksChanged();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to update task", "error");
    }
  };

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    const txt = newTaskText.trim();
    if (!txt || !meetings[0]) return;
    try {
      const created = await api.createActionItem(meetings[0].id, {
        text: txt,
        assignee: "Richa Kadian",
      });
      setTasks((prev) => [
        { item: created, meetingId: meetings[0].id, meetingTitle: meetings[0].title },
        ...prev,
      ]);
      setNewTaskText("");
      onTasksChanged();
      toast("Task added to latest meeting");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to create task", "error");
    }
  };

  const visible =
    filter === "mine"
      ? tasks.filter(
          (t) =>
            !t.item.assignee ||
            t.item.assignee.toLowerCase().includes("richa") ||
            t.item.assignee.toLowerCase().includes("alex")
        )
      : tasks;

  return (
    <div className="flex-1 flex flex-col justify-between max-w-2xl w-full mx-auto px-4 py-6 space-y-4">
      <div className="space-y-4">
        <div className="flex justify-center">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-[var(--border)] bg-[var(--bg-surface)] text-xs font-medium">
            <ListChecks className="w-3.5 h-3.5 text-[#F97316]" />
            <span>Task Manager</span>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2">
          <div className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] p-0.5 text-xs font-medium">
            <button
              type="button"
              onClick={() => setFilter("mine")}
              className={`px-3 py-1 rounded-md ${
                filter === "mine"
                  ? "bg-[var(--bg-muted)] text-[var(--text-primary)]"
                  : "text-[var(--text-muted)]"
              }`}
            >
              My Tasks
            </button>
            <button
              type="button"
              onClick={() => setFilter("all")}
              className={`px-3 py-1 rounded-md ${
                filter === "all"
                  ? "bg-[var(--bg-muted)] text-[var(--text-primary)]"
                  : "text-[var(--text-muted)]"
              }`}
            >
              All Tasks
            </button>
          </div>
          <span className="text-xs text-[var(--text-muted)]">
            Today · {visible.filter((t) => !t.item.is_completed).length} open
          </span>
        </div>

        <div className="space-y-2 max-h-[340px] overflow-y-auto">
          {loading ? (
            <div className="h-24 rounded-xl bg-[var(--bg-surface)] border border-[var(--border)] animate-pulse" />
          ) : visible.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--border)] p-6 text-center text-xs text-[var(--text-muted)]">
              No tasks in this view. Add one below!
            </div>
          ) : (
            visible.map((entry) => (
              <div
                key={entry.item.id}
                className="p-3 rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] flex items-start gap-2.5"
              >
                <button
                  type="button"
                  onClick={() => toggleTask(entry)}
                  aria-label="Toggle task completion"
                  className="mt-0.5 shrink-0"
                >
                  {entry.item.is_completed ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  ) : (
                    <Circle className="w-4 h-4 text-slate-400 hover:text-[#6E4AFF]" />
                  )}
                </button>
                <div className="min-w-0 flex-1 text-xs">
                  <p
                    className={
                      entry.item.is_completed
                        ? "line-through text-[var(--text-muted)]"
                        : "text-[var(--text-primary)] font-medium"
                    }
                  >
                    {entry.item.text}
                  </p>
                  <Link
                    href={`/meetings/${entry.meetingId}?from=home`}
                    className="text-[11px] text-[#6E4AFF] hover:underline inline-flex items-center gap-0.5 mt-0.5"
                  >
                    {entry.meetingTitle}
                    <ExternalLink className="w-2.5 h-2.5" />
                  </Link>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <form
        onSubmit={handleAddTask}
        className="rounded-2xl border border-[var(--border)] bg-[var(--bg-surface)] p-3 flex items-center gap-2"
      >
        <input
          type="text"
          value={newTaskText}
          onChange={(e) => setNewTaskText(e.target.value)}
          placeholder="Ask about your tasks or add a new one..."
          className="flex-1 bg-transparent text-xs focus:outline-none"
        />
        <button
          type="submit"
          disabled={!newTaskText.trim()}
          className="w-8 h-8 rounded-lg bg-[#6E4AFF] hover:bg-[#5B45F8] disabled:opacity-40 text-white flex items-center justify-center"
        >
          <ArrowUp className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}

export function HomeCenterDailyBrief({
  meetings,
}: {
  meetings: MeetingListItem[];
}) {
  const router = useRouter();
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState<string | null>(null);

  const askBrief = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim() || !meetings[0]) return;
    const res = await api.askFred(meetings[0].id, question.trim()).catch(() => null);
    setAnswer(res?.answer || "No matching details found.");
    setQuestion("");
  };

  return (
    <div className="flex-1 flex flex-col justify-between max-w-2xl w-full mx-auto px-4 py-6 space-y-4">
      <div className="space-y-4">
        <div className="flex justify-center">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-[var(--border)] bg-[var(--bg-surface)] text-xs font-medium">
            <Radio className="w-3.5 h-3.5 text-[#EC4899]" />
            <span>Daily Brief</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#6E4AFF] to-[#EC4899] text-white flex items-center justify-center shrink-0">
            <Radio className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-[var(--text-primary)]">Daily Brief</h2>
            <p className="text-xs text-[var(--text-muted)]">
              Today · {meetings.length} meeting{meetings.length === 1 ? "" : "s"}
            </p>
          </div>
        </div>

        {meetings.length === 0 ? (
          <div className="py-10 text-center space-y-2">
            <p className="text-sm font-semibold text-[var(--text-primary)]">No daily brief yet</p>
            <p className="text-xs text-[var(--text-muted)]">
              Record or upload a meeting to populate your Daily Brief.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5 max-h-[340px] overflow-y-auto">
            {meetings.slice(0, 4).map((m) => (
              <Link
                key={m.id}
                href={`/meetings/${m.id}?from=home`}
                className="block p-3.5 rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] hover:border-[#6E4AFF] transition space-y-1"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[var(--text-primary)]">{m.title}</span>
                  <span className="text-[var(--text-muted)]">{formatMeetingDate(m.date)}</span>
                </div>
                {m.summary_overview && (
                  <p className="text-xs text-[var(--text-secondary)] line-clamp-2">
                    {m.summary_overview.replace(/^#{1,6}\s+/gm, "").replace(/\*\*/g, "")}
                  </p>
                )}
              </Link>
            ))}
          </div>
        )}

        {answer && (
          <div className="rounded-xl border border-[#6E4AFF]/40 bg-[#F1EFFD]/50 dark:bg-[#23203A]/50 p-3 text-xs">
            {answer}
          </div>
        )}
      </div>

      <form
        onSubmit={askBrief}
        className="rounded-2xl border border-[var(--border)] bg-[var(--bg-surface)] p-3 flex items-center gap-2"
      >
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask about this brief"
          className="flex-1 bg-transparent text-xs focus:outline-none"
        />
        <button
          type="button"
          onClick={() => router.push("/integrations")}
          className="text-[11px] text-[var(--text-muted)] hover:text-[#6E4AFF]"
        >
          Connectors
        </button>
        <button
          type="submit"
          disabled={!question.trim()}
          className="w-8 h-8 rounded-lg bg-[#6E4AFF] hover:bg-[#5B45F8] disabled:opacity-40 text-white flex items-center justify-center"
        >
          <ArrowUp className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}

export function HomeCenterMeetingPrep({
  scheduled,
  onOpenCapture,
}: {
  scheduled: ScheduledMeeting[];
  onOpenCapture: (tab: CaptureTab) => void;
}) {
  return (
    <div className="flex-1 flex flex-col justify-between max-w-2xl w-full mx-auto px-4 py-6 space-y-4">
      <div className="space-y-4">
        <div className="flex justify-center">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-[var(--border)] bg-[var(--bg-surface)] text-xs font-medium">
            <Calendar className="w-3.5 h-3.5 text-[#06B6D4]" />
            <span>Upcoming</span>
          </div>
        </div>

        {scheduled.length === 0 ? (
          <div className="py-14 text-center space-y-3">
            <div className="w-10 h-10 rounded-xl bg-[#F1EFFD] dark:bg-[#23203A] text-[#6E4AFF] flex items-center justify-center mx-auto">
              <CalendarPlus className="w-5 h-5" />
            </div>
            <h2 className="text-base font-bold text-[var(--text-primary)]">
              No upcoming meetings to prepare for
            </h2>
            <p className="text-xs text-[var(--text-muted)] max-w-sm mx-auto">
              Review key takeaways from past meetings and get insights on participants.
            </p>
            <button
              type="button"
              onClick={() => onOpenCapture("live")}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#6E4AFF] hover:bg-[#5B45F8] text-white text-xs font-semibold"
            >
              <Plus className="w-3.5 h-3.5" /> Capture
            </button>
          </div>
        ) : (
          <div className="space-y-2.5">
            {scheduled.map((s) => (
              <div
                key={s.id}
                className="p-4 rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] space-y-1"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-[var(--text-primary)]">
                    {s.title}
                  </span>
                  <span className="text-[11px] px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-500 font-medium">
                    {s.duration_minutes}m
                  </span>
                </div>
                <p className="text-xs text-[var(--text-muted)]">
                  {new Date(s.scheduled_at).toLocaleString()}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="flex justify-center">
        <Link
          href="/calendar?schedule=1"
          className="text-xs font-semibold text-[#6E4AFF] hover:underline"
        >
          Open Scheduler to add an upcoming meeting →
        </Link>
      </div>
    </div>
  );
}

export function HomeCenterChat({
  prompt,
  setPrompt,
  searching,
  askAnswer,
  hits,
  onSubmit,
  onOpenCapture,
  onGoToSection,
}: {
  prompt: string;
  setPrompt: (v: string) => void;
  searching: boolean;
  askAnswer: string | null;
  hits: GlobalSearchHit[] | null;
  onSubmit: (e: React.FormEvent) => void;
  onOpenCapture: (tab: CaptureTab) => void;
  onGoToSection: (s: HomeSection) => void;
}) {
  const router = useRouter();
  const { toast } = useToast();

  return (
    <div className="w-full max-w-[660px] mx-auto space-y-6 px-1">
      <h2 className="text-2xl sm:text-[26px] font-semibold text-center tracking-tight leading-snug text-[#111827] dark:text-white">
        How can I help you today?
      </h2>

      <form
        onSubmit={onSubmit}
        className="rounded-xl border border-[#E5E7EB] dark:border-[#2A2A30] bg-white dark:bg-[#16161A] px-4 pt-3.5 pb-3 shadow-xs focus-within:border-[#6E4AFF]/70 transition"
      >
        <textarea
          rows={2}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              onSubmit(e);
            }
          }}
          placeholder="Ask, find, or tell me what to do next"
          className="w-full resize-none bg-transparent text-sm text-[#111827] dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-400 focus:outline-none"
        />
        <div className="flex items-center justify-between pt-2">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onOpenCapture("transcript")}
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
              onClick={() => toast("Auto mode selects the best meeting context automatically.", "info")}
              className="hidden sm:inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium text-slate-500 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-[#24242C] transition"
            >
              <span>Auto</span>
              <ChevronDown className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={() => onOpenCapture("record")}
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

      {/* AskFred / Search Results */}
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

      {/* 4 Desktop Home Shortcut Cards matching Screenshots 1 & 2 */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={() => onGoToSection("email")}
          className="text-left p-3.5 rounded-xl border border-[#EAECF0] dark:border-[#24242C] bg-white dark:bg-[#16161B] hover:border-[#6E4AFF] transition flex flex-col justify-between gap-3 min-h-[104px]"
        >
          <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-[#22222A] flex items-center justify-center shrink-0">
            <svg viewBox="0 0 24 24" className="w-4 h-4" aria-hidden="true">
              <path fill="#4285F4" d="M3 7.5V18a1.5 1.5 0 0 0 1.5 1.5H7V11L3 7.5z" />
              <path fill="#34A853" d="M21 7.5V18a1.5 1.5 0 0 1-1.5 1.5H17V11l4-3.5z" />
              <path fill="#FBBC05" d="M17 11V6.2L21 7.5 17 11z" />
              <path fill="#EA4335" d="M7 11V6.2L12 10l5-3.8V11l-5 3.8L7 11z" />
              <path fill="#C5221F" d="M3 7.5 7 6.2V11L3 7.5z" />
            </svg>
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#111827] dark:text-white truncate">
              Connect Gmail
            </p>
            <p className="text-[11px] text-slate-500 dark:text-zinc-400 truncate mt-0.5">
              Sort &amp; draft replies
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => router.push("/integrations")}
          className="text-left p-3.5 rounded-xl border border-[#EAECF0] dark:border-[#24242C] bg-white dark:bg-[#16161B] hover:border-[#6E4AFF] transition flex flex-col justify-between gap-3 min-h-[104px]"
        >
          <div className="flex items-center -space-x-1.5 shrink-0">
            <span className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-[#22222A] border border-white dark:border-[#16161B] flex items-center justify-center">
              <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" aria-hidden="true">
                <path fill="#FC6D26" d="m12 20-3.5-10h7L12 20z" />
                <path fill="#E24329" d="M12 20 8.5 10H3.8L12 20z" />
                <path fill="#FCA326" d="M3.8 10 2.5 14a.9.9 0 0 0 .3 1l9.2 5-8.2-10z" />
                <path fill="#E24329" d="M12 20l3.5-10h4.7L12 20z" />
                <path fill="#FCA326" d="M20.2 10l1.3 4a.9.9 0 0 1-.3 1L12 20l8.2-10z" />
              </svg>
            </span>
            <span className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-[#22222A] border border-white dark:border-[#16161B] flex items-center justify-center">
              <span className="w-3.5 h-3.5 rounded-full bg-gradient-to-tr from-[#5E6AD2] to-white block" />
            </span>
            <span className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-[#22222A] border border-white dark:border-[#16161B] flex items-center justify-center">
              <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 text-[#5E6AD2]" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M5 17 17 5M9 5h8v8M5 11l8 8" />
              </svg>
            </span>
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#111827] dark:text-white truncate">
              Link your dev tools
            </p>
            <p className="text-[11px] text-slate-500 dark:text-zinc-400 truncate mt-0.5">
              Track issues
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => toast("Zoom integration is Coming Soon — use Add to live meeting.", "info")}
          className="text-left p-3.5 rounded-xl border border-[#EAECF0] dark:border-[#24242C] bg-white dark:bg-[#16161B] hover:border-[#6E4AFF] transition flex flex-col justify-between gap-3 min-h-[104px]"
        >
          <div className="w-8 h-8 rounded-lg bg-[#2D8CFF] flex items-center justify-center shrink-0">
            <Video className="w-4 h-4 text-white" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#111827] dark:text-white truncate">
              Connect Zoom
            </p>
            <p className="text-[11px] text-slate-500 dark:text-zinc-400 truncate mt-0.5">
              Capture every call
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onOpenCapture("media")}
          className="text-left p-3.5 rounded-xl border border-[#EAECF0] dark:border-[#24242C] bg-white dark:bg-[#16161B] hover:border-[#6E4AFF] transition flex flex-col justify-between gap-3 min-h-[104px]"
        >
          <div className="w-8 h-8 rounded-lg bg-[#F1EFFD] dark:bg-[#23203A] flex items-center justify-center shrink-0">
            <Upload className="w-4 h-4 text-[#6E4AFF] dark:text-[#9F8CFF]" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#111827] dark:text-white truncate">
              Upload recording
            </p>
            <p className="text-[11px] text-slate-500 dark:text-zinc-400 truncate mt-0.5">
              Get instant AI notes
            </p>
          </div>
        </button>
      </section>
    </div>
  );
}
