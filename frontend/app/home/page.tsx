"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  Bot,
  Calendar,
  Info,
  Layers,
  ListChecks,
  Menu,
  Moon,
  Play,
  Plus,
  Radio,
  Settings,
  Sparkles,
  Sun,
  User,
  Video,
  X,
} from "lucide-react";
import AppShell from "@/components/AppShell";
import CaptureSheet from "@/components/CaptureSheet";
import CreateMeetingModal, { type CaptureTab } from "@/components/CreateMeetingModal";
import HomeChatThread from "@/components/HomeChatThread";
import HomeSidebar from "@/components/HomeSidebar";
import {
  EmailAssistantView,
  FredBotsView,
  HomeCenterChat,
  HomeCenterDailyBrief,
  HomeCenterMeetingPrep,
  SlackAssistantView,
  TaskManagerView,
  type HomeSection,
} from "@/components/HomeWorkspace";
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
import { useTheme } from "@/components/ThemeContext";
import { useToast } from "@/components/ToastContext";
import { api } from "@/lib/api";
import type {
  ChatConversation,
  ChatConversationSummary,
  MeetingListItem,
  ScheduledMeeting,
} from "@/lib/types";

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

function FirefliesHomeContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { dark, toggleDark } = useTheme();
  const { toast } = useToast();

  const [section, setSection] = useState<HomeSection>("chat");
  const [prompt, setPrompt] = useState("");
  const [searching, setSearching] = useState(false);
  const [chats, setChats] = useState<ChatConversationSummary[]>([]);
  const [activeChat, setActiveChat] = useState<ChatConversation | null>(null);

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
      api.listChats().catch(() => [] as ChatConversationSummary[]),
    ])
      .then(([meetings, scheduled, chatList]) => {
        setAllMeetings(meetings);
        setScheduledMeetings(scheduled);
        setChats(chatList);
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

  useEffect(() => {
    const chatIdParam = searchParams.get("chatId");
    const sectionParam = searchParams.get("section") as HomeSection | null;
    if (chatIdParam) {
      const idNum = Number(chatIdParam);
      if (Number.isFinite(idNum) && idNum > 0) {
        api
          .getChat(idNum)
          .then((conv) => {
            setSection("chat");
            setActiveChat(conv);
          })
          .catch(() => {
            setActiveChat(null);
          });
      }
    } else if (sectionParam) {
      queueMicrotask(() => {
        setActiveChat(null);
        setSection(sectionParam);
      });
    }
  }, [searchParams]);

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

  const handleNewChat = () => {
    setSection("chat");
    setActiveChat(null);
    setPrompt("");
    router.replace("/home");
  };

  const handleSelectChat = async (chatId: number) => {
    try {
      const conv = await api.getChat(chatId);
      setSection("chat");
      setActiveChat(conv);
      router.replace(`/home?chatId=${conv.id}`);
    } catch {
      toast("Could not load conversation.", "error");
    }
  };

  const handleDeleteChat = async (chatId: number) => {
    try {
      await api.deleteChat(chatId);
      setChats((prev) => prev.filter((c) => c.id !== chatId));
      if (activeChat?.id === chatId) {
        handleNewChat();
      }
      toast("Conversation deleted.", "info");
    } catch {
      toast("Failed to delete conversation.", "error");
    }
  };

  const handleAskSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = prompt.trim();
    if (!q || searching) return;

    setSearching(true);
    setPrompt("");
    try {
      const conv = await api.createChat({ question: q });
      setActiveChat(conv);
      setChats((prev) => [
        {
          id: conv.id,
          title: conv.title,
          meeting_id: conv.meeting_id,
          created_at: conv.created_at,
          updated_at: conv.updated_at,
        },
        ...prev.filter((c) => c.id !== conv.id),
      ]);
      router.replace(`/home?chatId=${conv.id}`);
    } catch {
      toast("Failed to reach AskFred assistant.", "error");
      setPrompt(q);
    } finally {
      setSearching(false);
    }
  };

  const handleFollowUp = async (question: string) => {
    if (!activeChat || searching) return;
    setSearching(true);
    try {
      const updated = await api.appendChatMessage(activeChat.id, { question });
      setActiveChat(updated);
      setChats((prev) => [
        {
          id: updated.id,
          title: updated.title,
          meeting_id: updated.meeting_id,
          created_at: updated.created_at,
          updated_at: updated.updated_at,
        },
        ...prev.filter((c) => c.id !== updated.id),
      ]);
    } catch {
      toast("Failed to send follow-up.", "error");
    } finally {
      setSearching(false);
    }
  };

  const openCaptureModal = (tab: CaptureTab) => {
    setCaptureTab(tab);
    setCreateOpen(true);
  };

  return (
    <AppShell pageTitle="Home" compactRail homeHeader hideMobileHeader>
      <div className="flex-1 flex min-h-0 bg-white dark:bg-[#111114] relative">
        <HomeSidebar
          chats={chats}
          activeChatId={activeChat?.id ?? null}
          activeSection={section}
          onSelectSection={(s) => {
            setActiveChat(null);
            setSection(s);
          }}
          onNewChat={handleNewChat}
          onSelectChat={handleSelectChat}
          onDeleteChat={handleDeleteChat}
        />

        {/* Main Center Area */}
        <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
          {/* Mobile Header (strictly < 640px so split-desktop keeps full desktop layout) */}
          <div className="sm:hidden px-4 pt-3.5 pb-3 flex items-center justify-between gap-3 bg-[var(--bg-surface)] border-b border-[var(--border)] shrink-0">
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

          {section === "email" ? (
            <EmailAssistantView
              onConnect={() =>
                toast("Email Assistant OAuth is Coming Soon in this demo workspace.", "info")
              }
            />
          ) : section === "slack" ? (
            <SlackAssistantView
              onConnect={() =>
                toast("Slack Assistant OAuth is Coming Soon in this demo workspace.", "info")
              }
              onManage={() => router.push("/integrations")}
            />
          ) : section === "fred_bots" ? (
            <FredBotsView meetings={allMeetings} />
          ) : section === "tasks" ? (
            <TaskManagerView onTasksChanged={refreshHomeData} />
          ) : section === "daily_brief" ? (
            <HomeCenterDailyBrief meetings={allMeetings} />
          ) : section === "meeting_prep" ? (
            <HomeCenterMeetingPrep
              scheduled={scheduledMeetings}
              onOpenCapture={openCaptureModal}
            />
          ) : activeChat ? (
            <HomeChatThread
              conversation={activeChat}
              sending={searching}
              onSendFollowUp={handleFollowUp}
            />
          ) : (
            <div className="px-4 sm:px-8 py-6 sm:py-10 flex-1 flex flex-col items-center">
              <div className="w-full max-w-2xl space-y-6">
                <div className="sm:min-h-[calc(100vh-11rem)] flex flex-col justify-center">
                  <HomeCenterChat
                    prompt={prompt}
                    setPrompt={setPrompt}
                    searching={searching}
                    askAnswer={null}
                    hits={null}
                    onSubmit={handleAskSubmit}
                    onOpenCapture={openCaptureModal}
                    onGoToSection={setSection}
                  />
                </div>

                {/* Recent Meetings Section (Mobile Home only; Desktop uses Meetings Library) */}
                <section className="sm:hidden space-y-3">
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

                {/* Personal Assistant Section Positioned Below (Mobile Home only) */}
                <section className="sm:hidden rounded-2xl border border-[#EAECF0] dark:border-[#2A2A32] bg-gradient-to-br from-[#F6F4FF] via-white to-white dark:from-[#1D1830] dark:via-[#1A1A20] dark:to-[#1A1A20] p-4 space-y-3 pb-5 mb-12">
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
          )}
        </div>
      </div>

      {/* Floating AskFred Button on Mobile */}
      <button
        type="button"
        onClick={() => router.push("/ai-skills")}
        aria-label="Open AskFred AI Assistant"
        className="sm:hidden fixed right-4 bottom-20 z-30 w-12 h-12 rounded-2xl bg-[#F1EFFD] dark:bg-[#23203A] border border-[#6E4AFF]/30 text-[#6E4AFF] dark:text-[#9F8CFF] shadow-lg flex items-center justify-center hover:scale-105 transition"
      >
        <Bot className="w-6 h-6" />
      </button>

      {/* Desktop Bottom-Right Get Started Pill & Help Button (matching app.fireflies.ai Home) */}
      <div className="hidden sm:flex items-center gap-2.5 fixed bottom-4 right-5 z-20">
        <Link
          href="/ai-skills"
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-[#E5E7EB] dark:border-[#2A2A32] bg-white dark:bg-[#18181D] text-xs font-medium text-[#111827] dark:text-zinc-200 shadow-lg hover:border-[#6E4AFF] transition"
        >
          <span className="w-3.5 h-3.5 rounded-full border-2 border-[#6E4AFF]/40 border-t-[#6E4AFF]" />
          <span>Get started · {Math.min(7, allMeetings.length)}/7</span>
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

      {/* Mobile Hamburger Workspace Drawer */}
      {menuOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 sm:hidden flex"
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
                <button
                  type="button"
                  onClick={toggleDark}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-[var(--bg-muted)] transition text-left"
                >
                  <span className="flex items-center gap-2.5">
                    {dark ? (
                      <Sun className="w-4 h-4 text-amber-400" />
                    ) : (
                      <Moon className="w-4 h-4 text-[var(--text-muted)]" />
                    )}
                    <span>Theme</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#F1EFFD] dark:bg-[#252038] text-[#5B45F8] dark:text-[#9F8CFF] font-semibold">
                      BETA
                    </span>
                  </span>
                  <span className="text-xs text-[var(--text-muted)]">
                    {dark ? "Dark" : "Light"}
                  </span>
                </button>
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

export default function FirefliesHomePage() {
  return (
    <Suspense fallback={null}>
      <FirefliesHomeContent />
    </Suspense>
  );
}
