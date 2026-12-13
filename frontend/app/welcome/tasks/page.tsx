"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUp,
  CheckCircle2,
  ChevronDown,
  Circle,
  ExternalLink,
  ListChecks,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import AppShell from "@/components/AppShell";
import HomeSidebar from "@/components/HomeSidebar";
import { useToast } from "@/components/ToastContext";
import { api } from "@/lib/api";
import type { ActionItem, ChatConversationSummary } from "@/lib/types";

type TaskFilter = "mine" | "all";
type GroupMode = "created" | "status" | "due";

function getCreatedGroupLabel(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Earlier";
  const now = new Date();
  const isToday =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();
  if (isToday) return "Today";
  const y = new Date(now);
  y.setDate(now.getDate() - 1);
  const isYesterday =
    d.getFullYear() === y.getFullYear() &&
    d.getMonth() === y.getMonth() &&
    d.getDate() === y.getDate();
  if (isYesterday) return "Yesterday";
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

export default function TaskManagerPage() {
  const { toast } = useToast();

  const [tasks, setTasks] = useState<ActionItem[]>([]);
  const [chats, setChats] = useState<ChatConversationSummary[]>([]);
  const [loading, setLoading] = useState(true);

  const [filter, setFilter] = useState<TaskFilter>("mine");
  const [groupBy, setGroupBy] = useState<GroupMode>("created");
  const [groupMenuOpen, setGroupMenuOpen] = useState(false);

  // Create / Edit Task Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<ActionItem | null>(null);
  const [formTitle, setFormTitle] = useState("");
  const [formDesc, setFormDesc] = useState("");
  const [formStatus, setFormStatus] = useState<"todo" | "in_progress" | "done">("todo");
  const [formDueDate, setFormDueDate] = useState("");
  const [formAssignee, setFormAssignee] = useState("Richa Kadian");
  const [formError, setFormError] = useState<string | null>(null);
  const [savingTask, setSavingTask] = useState(false);

  // Bottom conversational input
  const [prompt, setPrompt] = useState("");
  const [assistantReply, setAssistantReply] = useState<string | null>(null);

  const loadTasks = useCallback(() => {
    setLoading(true);
    Promise.all([
      api.listAllTasks().catch(() => [] as ActionItem[]),
      api.listChats().catch(() => [] as ChatConversationSummary[]),
    ])
      .then(([tList, cList]) => {
        setTasks(tList);
        setChats(cList);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    queueMicrotask(() => loadTasks());
  }, [loadTasks]);

  const assigneeOptions = useMemo(() => {
    const base = new Set(["Richa Kadian", "Nitin", "Rahul", "Priya", "Unassigned"]);
    tasks.forEach((t) => {
      if (t.assignee?.trim()) base.add(t.assignee.trim());
    });
    return Array.from(base);
  }, [tasks]);

  // My Tasks filters strictly by the demo user's identity ("Richa Kadian")
  const visibleTasks = useMemo(() => {
    if (filter === "mine") {
      return tasks.filter(
        (t) => t.assignee && t.assignee.trim().toLowerCase().includes("richa")
      );
    }
    return tasks;
  }, [tasks, filter]);

  const groupedTasks = useMemo(() => {
    const groups = new Map<string, ActionItem[]>();
    if (groupBy === "created") {
      groups.set("Today", []);
    }
    for (const t of visibleTasks) {
      let key = "Other";
      if (groupBy === "created") {
        key = getCreatedGroupLabel(t.created_at);
      } else if (groupBy === "status") {
        const st = t.is_completed ? "done" : t.status || "todo";
        key = st === "done" ? "Done" : st === "in_progress" ? "In Progress" : "To Do";
      } else {
        key = t.due_date ? `Due ${t.due_date}` : "No due date";
      }
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(t);
    }
    return Array.from(groups.entries());
  }, [visibleTasks, groupBy]);

  const openCreateModal = (defaultDueToday = false) => {
    setEditingTask(null);
    setFormTitle("");
    setFormDesc("");
    setFormStatus("todo");
    setFormDueDate(defaultDueToday ? new Date().toISOString().slice(0, 10) : "");
    setFormAssignee("Richa Kadian");
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (task: ActionItem) => {
    setEditingTask(task);
    setFormTitle(task.text);
    setFormDesc(task.description || "");
    setFormStatus(
      task.is_completed
        ? "done"
        : task.status === "in_progress"
        ? "in_progress"
        : "todo"
    );
    setFormDueDate(task.due_date || "");
    setFormAssignee(task.assignee || "Unassigned");
    setFormError(null);
    setModalOpen(true);
  };

  const handleSaveTask = async (e: React.FormEvent) => {
    e.preventDefault();
    const titleTrim = formTitle.trim();
    if (!titleTrim) {
      setFormError("Task title is required.");
      return;
    }
    setSavingTask(true);
    setFormError(null);
    const assigneeVal = formAssignee === "Unassigned" ? "" : formAssignee;
    try {
      if (editingTask) {
        const updated = await api.updateActionItem(editingTask.id, {
          text: titleTrim,
          description: formDesc.trim(),
          status: formStatus,
          due_date: formDueDate,
          assignee: assigneeVal,
          is_completed: formStatus === "done",
        });
        setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
        toast("Task updated.", "success");
      } else {
        const created = await api.createStandaloneTask({
          text: titleTrim,
          description: formDesc.trim() || undefined,
          status: formStatus,
          due_date: formDueDate || undefined,
          assignee: assigneeVal || undefined,
          is_completed: formStatus === "done",
        });
        setTasks((prev) => [created, ...prev]);
        toast("Task created.", "success");
      }
      setModalOpen(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to save task";
      setFormError(msg);
      toast(msg, "error");
    } finally {
      setSavingTask(false);
    }
  };

  const toggleCompletion = async (task: ActionItem) => {
    try {
      const nextDone = !task.is_completed;
      const updated = await api.updateActionItem(task.id, {
        is_completed: nextDone,
        status: nextDone ? "done" : "todo",
      });
      setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to update task", "error");
    }
  };

  const handleDeleteTask = async (task: ActionItem) => {
    try {
      await api.deleteActionItem(task.id);
      setTasks((prev) => prev.filter((t) => t.id !== task.id));
      toast("Task deleted.", "info");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to delete task", "error");
    }
  };

  const handlePlanMyDay = () => {
    const open = visibleTasks.filter((t) => !t.is_completed);
    if (open.length === 0) {
      setAssistantReply(
        "You have 0 open tasks in this view. Click + New task to add something to your day."
      );
      return;
    }
    const lines = open.slice(0, 5).map((t, i) => {
      const src = t.meeting_title ? ` (${t.meeting_title})` : "";
      return `${i + 1}. ${t.text}${src}`;
    });
    setAssistantReply(
      `Here is a suggested focus order for your ${open.length} open task${
        open.length === 1 ? "" : "s"
      }:\n\n${lines.join("\n")}`
    );
  };

  const handleBottomSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = prompt.trim();
    if (!q) return;
    setPrompt("");
    const isQuestion = q.endsWith("?") || /^(what|which|how|plan|list|show)\b/i.test(q);
    if (isQuestion) {
      handlePlanMyDay();
      return;
    }
    try {
      const created = await api.createStandaloneTask({
        text: q,
        assignee: "Richa Kadian",
        status: "todo",
      });
      setTasks((prev) => [created, ...prev]);
      toast("Task added.", "success");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to add task", "error");
    }
  };

  const groupLabels: Record<GroupMode, string> = {
    created: "Created date",
    status: "Status",
    due: "Due date",
  };

  return (
    <AppShell pageTitle="Task Manager" compactRail homeHeader hideMobileHeader>
      <div className="flex-1 flex min-h-0 bg-white dark:bg-[#111114] relative">
        <HomeSidebar chats={chats} activeSection="tasks" />

        <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
          <div className="flex-1 overflow-y-auto px-4 sm:px-8 pt-5 pb-6 flex flex-col">
            <div className="max-w-3xl w-full mx-auto space-y-5 flex-1">
              {/* Centered Task Manager Pill */}
              <div className="flex justify-center pt-1">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-[#E5E7EB] dark:border-[#27272C] bg-white dark:bg-[#1B1B20] text-xs font-medium text-[#111827] dark:text-zinc-100">
                  <ListChecks className="w-3.5 h-3.5 text-[#3B82F6]" />
                  <span>Task Manager</span>
                </div>
              </div>

              {/* Filter Tabs + Group By + Purple New Task Button */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex rounded-lg border border-[#E5E7EB] dark:border-[#27272C] bg-[#F9FAFB] dark:bg-[#18181D] p-0.5 text-xs font-medium">
                  <button
                    type="button"
                    onClick={() => setFilter("mine")}
                    className={`px-3 py-1.5 rounded-md transition ${
                      filter === "mine"
                        ? "bg-white dark:bg-[#27272E] text-[#111827] dark:text-white shadow-2xs"
                        : "text-slate-500 dark:text-zinc-400 hover:text-[#111827] dark:hover:text-white"
                    }`}
                  >
                    My Tasks
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilter("all")}
                    className={`px-3 py-1.5 rounded-md transition ${
                      filter === "all"
                        ? "bg-white dark:bg-[#27272E] text-[#111827] dark:text-white shadow-2xs"
                        : "text-slate-500 dark:text-zinc-400 hover:text-[#111827] dark:hover:text-white"
                    }`}
                  >
                    All Tasks
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setGroupMenuOpen((o) => !o)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E5E7EB] dark:border-[#27272C] bg-white dark:bg-[#18181D] text-xs text-slate-600 dark:text-zinc-300 hover:border-[#6E4AFF] transition"
                    >
                      <span className="text-slate-400">Group by</span>
                      <span className="font-medium text-[#111827] dark:text-white">
                        {groupLabels[groupBy]}
                      </span>
                      <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                    </button>

                    {groupMenuOpen && (
                      <div className="absolute right-0 mt-1.5 w-40 rounded-xl border border-[#EAECF0] dark:border-[#2A2A30] bg-white dark:bg-[#1A1A1F] shadow-xl p-1 z-30">
                        {(Object.keys(groupLabels) as GroupMode[]).map((mode) => (
                          <button
                            key={mode}
                            type="button"
                            onClick={() => {
                              setGroupBy(mode);
                              setGroupMenuOpen(false);
                            }}
                            className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs transition ${
                              groupBy === mode
                                ? "bg-slate-100 dark:bg-[#25252C] font-semibold text-[#111827] dark:text-white"
                                : "text-slate-600 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-[#222228]"
                            }`}
                          >
                            {groupLabels[mode]}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => openCreateModal(false)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#6E4AFF] hover:bg-[#5B45F8] text-white text-xs font-semibold shadow-2xs transition"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>New task</span>
                  </button>
                </div>
              </div>

              {/* Work App Integration Banner */}
              <div className="rounded-xl border border-[#EAECF0] dark:border-[#24242A] bg-[#F9FAFB] dark:bg-[#17171C] px-4 py-2.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex items-center gap-1 shrink-0">
                    <span className="w-5 h-5 rounded bg-rose-500/15 text-rose-500 text-[10px] font-bold flex items-center justify-center">
                      A
                    </span>
                    <span className="w-5 h-5 rounded bg-amber-500/15 text-amber-500 text-[10px] font-bold flex items-center justify-center">
                      M
                    </span>
                    <span className="w-5 h-5 rounded bg-sky-500/15 text-sky-500 text-[10px] font-bold flex items-center justify-center">
                      T
                    </span>
                    <span className="w-5 h-5 rounded bg-purple-500/15 text-purple-400 text-[10px] font-bold flex items-center justify-center">
                      C
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-zinc-300 truncate">
                    Automatically send all your tasks to your work apps.
                  </p>
                </div>
                <Link
                  href="/integrations"
                  className="text-xs font-medium text-[#6E4AFF] dark:text-[#9F8CFF] hover:underline shrink-0"
                >
                  Connect
                </Link>
              </div>

              {/* Date-Grouped Tasks + Inline "+ New Task" */}
              {loading ? (
                <div className="space-y-2.5">
                  <div className="h-14 rounded-xl bg-slate-100 dark:bg-[#1A1A1F] animate-pulse" />
                  <div className="h-14 rounded-xl bg-slate-100 dark:bg-[#1A1A1F] animate-pulse" />
                </div>
              ) : (
                <div className="space-y-5">
                  {groupedTasks.map(([groupLabel, groupItems]) => (
                    <div key={groupLabel} className="space-y-2">
                      <div className="flex items-center gap-2 text-xs font-semibold text-[#111827] dark:text-white">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#6E4AFF]" />
                        <span>{groupLabel}</span>
                        <span className="text-slate-400 font-normal">{groupItems.length}</span>
                      </div>

                      {groupLabel === "Today" && (
                        <button
                          type="button"
                          onClick={() => openCreateModal(true)}
                          className="w-full flex items-center gap-2 px-4 py-3 rounded-xl border border-[#EAECF0] dark:border-[#24242A] bg-white dark:bg-[#16161A] hover:border-[#6E4AFF] text-xs text-slate-500 dark:text-zinc-400 transition text-left"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>New Task</span>
                        </button>
                      )}

                      {groupItems.map((task) => (
                        <div
                          key={task.id}
                          className="rounded-xl border border-[#EAECF0] dark:border-[#24242A] bg-white dark:bg-[#16161A] px-4 py-3 flex items-start justify-between gap-3 group"
                        >
                          <div className="flex items-start gap-3 min-w-0 flex-1">
                            <button
                              type="button"
                              onClick={() => toggleCompletion(task)}
                              aria-label={
                                task.is_completed ? "Mark task incomplete" : "Mark task complete"
                              }
                              className="mt-0.5 shrink-0"
                            >
                              {task.is_completed ? (
                                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                              ) : (
                                <Circle className="w-4 h-4 text-slate-400 hover:text-[#6E4AFF]" />
                              )}
                            </button>

                            <div className="min-w-0 flex-1 space-y-1">
                              <p
                                className={`text-xs font-medium ${
                                  task.is_completed
                                    ? "line-through text-slate-400 dark:text-zinc-500"
                                    : "text-[#111827] dark:text-zinc-100"
                                }`}
                              >
                                {task.text}
                              </p>
                              {task.description && (
                                <p className="text-[11px] text-slate-500 dark:text-zinc-400 line-clamp-2">
                                  {task.description}
                                </p>
                              )}
                              <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                                {task.status === "in_progress" && !task.is_completed && (
                                  <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-500 font-medium">
                                    In Progress
                                  </span>
                                )}
                                {task.assignee && <span>Assignee: {task.assignee}</span>}
                                {task.due_date && <span>Due: {task.due_date}</span>}
                                {task.meeting_id && task.meeting_title ? (
                                  <Link
                                    href={`/meetings/${task.meeting_id}?from=tasks`}
                                    className="text-[#6E4AFF] dark:text-[#9F8CFF] hover:underline inline-flex items-center gap-0.5"
                                  >
                                    {task.meeting_title}
                                    <ExternalLink className="w-2.5 h-2.5" />
                                  </Link>
                                ) : (
                                  <span className="text-slate-500">Standalone</span>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => openEditModal(task)}
                              aria-label={`Edit task ${task.text}`}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-[#111827] dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#222228] transition"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteTask(task)}
                              aria-label={`Delete task ${task.text}`}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              )}

              {assistantReply && (
                <div className="rounded-xl border border-[#6E4AFF]/40 bg-[#F1EFFD]/50 dark:bg-[#1F1B2E] p-3.5 text-xs text-[#111827] dark:text-zinc-100 whitespace-pre-line">
                  {assistantReply}
                </div>
              )}
            </div>
          </div>

          {/* Bottom Suggestions + Conversational Input */}
          <div className="px-4 sm:px-8 pb-4 pt-2 shrink-0">
            <div className="max-w-3xl mx-auto sm:pr-44 space-y-2.5">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handlePlanMyDay}
                  className="px-3 py-1.5 rounded-lg border border-[#E5E7EB] dark:border-[#2A2A30] bg-white dark:bg-[#1B1B20] hover:border-[#6E4AFF] text-xs font-medium text-[#111827] dark:text-zinc-200 transition"
                >
                  Plan my day
                </button>
                <button
                  type="button"
                  onClick={() => openCreateModal(true)}
                  className="px-3 py-1.5 rounded-lg border border-[#E5E7EB] dark:border-[#2A2A30] bg-white dark:bg-[#1B1B20] hover:border-[#6E4AFF] text-xs font-medium text-[#111827] dark:text-zinc-200 transition"
                >
                  Add my to-dos for today
                </button>
              </div>

              <form
                onSubmit={handleBottomSubmit}
                className="rounded-xl border border-[#E5E7EB] dark:border-[#2A2A30] bg-white dark:bg-[#16161A] px-3.5 py-2.5 flex items-center gap-2 focus-within:border-[#6E4AFF]/70 transition"
              >
                <input
                  type="text"
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="Ask about your tasks or add a new one"
                  className="flex-1 bg-transparent text-sm text-[#111827] dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!prompt.trim()}
                  aria-label="Submit task prompt"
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
            <span>Get started · 0/7</span>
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

      {/* Create / Edit Task Modal (Opaque Charcoal, Required Title Validation) */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          onClick={() => setModalOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={editingTask ? "Edit Task" : "New Task"}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-[#EAECF0] dark:border-[#27272C] bg-white dark:bg-[#16161A] shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-[#EAECF0] dark:border-[#27272C] flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#111827] dark:text-white">
                {editingTask ? "Edit Task" : "New Task"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close task modal"
                className="p-1 rounded-lg text-slate-400 hover:text-[#111827] dark:hover:text-white transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveTask} className="p-5 space-y-4 text-xs">
              {formError && (
                <div className="px-3 py-2 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-500">
                  {formError}
                </div>
              )}

              <div className="space-y-1.5">
                <label className="block font-medium text-[#111827] dark:text-zinc-200">
                  Title <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="Enter task title"
                  autoFocus
                  className="w-full px-3 py-2 rounded-lg border border-[#E5E7EB] dark:border-[#2A2A30] bg-white dark:bg-[#1D1D22] text-sm text-[#111827] dark:text-white focus:outline-none focus:border-[#6E4AFF]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block font-medium text-[#111827] dark:text-zinc-200">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={formDesc}
                  onChange={(e) => setFormDesc(e.target.value)}
                  placeholder="Optional context or next steps"
                  className="w-full px-3 py-2 rounded-lg border border-[#E5E7EB] dark:border-[#2A2A30] bg-white dark:bg-[#1D1D22] text-xs text-[#111827] dark:text-white focus:outline-none focus:border-[#6E4AFF] resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="block font-medium text-[#111827] dark:text-zinc-200">
                    Status
                  </label>
                  <select
                    value={formStatus}
                    onChange={(e) =>
                      setFormStatus(e.target.value as "todo" | "in_progress" | "done")
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#E5E7EB] dark:border-[#2A2A30] bg-white dark:bg-[#1D1D22] text-xs text-[#111827] dark:text-white focus:outline-none focus:border-[#6E4AFF]"
                  >
                    <option value="todo">To Do</option>
                    <option value="in_progress">In Progress</option>
                    <option value="done">Done</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block font-medium text-[#111827] dark:text-zinc-200">
                    Due date
                  </label>
                  <input
                    type="date"
                    value={formDueDate}
                    onChange={(e) => setFormDueDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#E5E7EB] dark:border-[#2A2A30] bg-white dark:bg-[#1D1D22] text-xs text-[#111827] dark:text-white focus:outline-none focus:border-[#6E4AFF]"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block font-medium text-[#111827] dark:text-zinc-200">
                  Assignee
                </label>
                <select
                  value={formAssignee}
                  onChange={(e) => setFormAssignee(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E5E7EB] dark:border-[#2A2A30] bg-white dark:bg-[#1D1D22] text-xs text-[#111827] dark:text-white focus:outline-none focus:border-[#6E4AFF]"
                >
                  {assigneeOptions.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#EAECF0] dark:border-[#27272C]">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-3.5 py-2 rounded-lg text-xs font-medium text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-[#222228] transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingTask}
                  className="px-4 py-2 rounded-lg bg-[#6E4AFF] hover:bg-[#5B45F8] disabled:opacity-50 text-white text-xs font-semibold transition"
                >
                  {savingTask ? "Saving..." : editingTask ? "Save Changes" : "Create Task"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
