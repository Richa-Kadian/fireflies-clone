"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Bell,
  Bot,
  Crown,
  Gift,
  Globe,
  Lock,
  Mail,
  MessageSquare,
  Moon,
  Plus,
  RotateCcw,
  Search,
  Shield,
  Sliders,
  Sun,
  Trash2,
  User,
  Video,
  X,
} from "lucide-react";
import FeedbackModal from "@/components/FeedbackModal";
import { useTheme } from "@/components/ThemeContext";
import { useToast } from "@/components/ToastContext";
import { api } from "@/lib/api";

type SettingsSection =
  | "language"
  | "recording"
  | "compliance"
  | "assistants"
  | "ai"
  | "account";

interface RecordingSettingsState {
  autoRecord: boolean;
  autoRecordRule: string;
  captureVideo: boolean;
  meetingLanguage: string;
  autoDelete: boolean;
  meetingPrivacy: string;
  publicAccess: boolean;
  autoRequestAccess: boolean;
  recapRecipients: string;
  recapInclude: string;
  prepEmail: string;
  alertWatchClip: boolean;
  alertCommentClip: boolean;
  notetakerName: string;
  recordRules: string[];
  restrictionRules: string[];
}

const STORAGE_KEY = "fireflies_recording_settings_v1";

const DEFAULT_SETTINGS: RecordingSettingsState = {
  autoRecord: true,
  autoRecordRule: "Record all calendar events with a meeting link",
  captureVideo: false,
  meetingLanguage: "English (Global)",
  autoDelete: false,
  meetingPrivacy: "Teammates & anyone with link",
  publicAccess: false,
  autoRequestAccess: true,
  recapRecipients: "Everyone on the invite",
  recapInclude: "Overview",
  prepEmail: "Send to all participants",
  alertWatchClip: true,
  alertCommentClip: true,
  notetakerName: "Fireflies.ai Notetaker RICHA",
  recordRules: [],
  restrictionRules: [],
};

const ANCHORS = [
  { id: "sec-recording", label: "Recording" },
  { id: "sec-privacy", label: "Privacy & Access" },
  { id: "sec-email", label: "Email Notification" },
  { id: "sec-clips", label: "Clip notifications" },
  { id: "sec-rules", label: "Recording Rules" },
  { id: "sec-notetaker", label: "Notetaker Preference" },
];

export default function SettingsPage() {
  const { dark, toggleDark } = useTheme();
  const { toast } = useToast();

  const [scope, setScope] = useState<"personal" | "team">("personal");
  const [activeNav, setActiveNav] = useState<SettingsSection>("recording");
  const [searchQuery, setSearchQuery] = useState("");
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [activeAnchor, setActiveAnchor] = useState("sec-recording");
  const [displayName, setDisplayName] = useState("Richa Kadian");
  const [resetting, setResetting] = useState(false);

  const [newRecordRule, setNewRecordRule] = useState("");
  const [addingRecordRule, setAddingRecordRule] = useState(false);
  const [newRestrictRule, setNewRestrictRule] = useState("");
  const [addingRestrictRule, setAddingRestrictRule] = useState(false);

  const [cfg, setCfg] = useState<RecordingSettingsState>(DEFAULT_SETTINGS);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        queueMicrotask(() => setCfg({ ...DEFAULT_SETTINGS, ...parsed }));
      }
    } catch {
      // ignore
    }
  }, []);

  const updateCfg = (patch: Partial<RecordingSettingsState>) => {
    setCfg((prev) => {
      const next = { ...prev, ...patch };
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleResetDemo = async () => {
    setResetting(true);
    try {
      const res = await api.resetDemoData();
      toast(`Demo workspace reset (${res.meetings_count} sample meetings restored)`);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to reset demo data", "error");
    } finally {
      setResetting(false);
    }
  };

  const matchesSearch = (keywords: string) =>
    !searchQuery.trim() || keywords.toLowerCase().includes(searchQuery.toLowerCase());

  const scrollToAnchor = (id: string) => {
    setActiveAnchor(id);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="h-screen overflow-hidden flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Top Trial / Demo Banner */}
      <div className="px-4 py-2 bg-[#1A1635] text-white text-xs flex items-center justify-center gap-2 shrink-0">
        <span>Educational Demo Workspace — Preferences are saved locally in your browser.</span>
        <Link href="/upgrade" className="text-[#A78BFA] hover:underline font-semibold">
          View Plans →
        </Link>
      </div>

      <div className="flex-1 flex min-h-0">
        {/* Left Settings Sidebar (matching Images 1-5) */}
        <aside className="hidden md:flex w-60 shrink-0 border-r border-[var(--border)] bg-[var(--bg-subtle)] flex-col justify-between p-3.5">
          <div className="space-y-4 overflow-y-auto">
            <div className="space-y-3">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back to Meetings</span>
              </Link>

              <div className="flex items-center gap-2.5 px-1">
                <div className="w-8 h-8 rounded-lg bg-[#6D524A] text-white font-bold text-xs flex items-center justify-center shrink-0">
                  R
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold truncate">{displayName}</p>
                  <p className="text-[11px] text-[var(--text-muted)]">Free Plan (Demo)</p>
                </div>
              </div>

              <div className="grid grid-cols-2 rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] p-0.5 text-xs font-medium">
                <button
                  type="button"
                  onClick={() => setScope("personal")}
                  className={`py-1.5 rounded-md transition ${
                    scope === "personal"
                      ? "bg-[var(--bg-muted)] text-[var(--text-primary)]"
                      : "text-[var(--text-muted)]"
                  }`}
                >
                  Personal
                </button>
                <button
                  type="button"
                  onClick={() => setScope("team")}
                  className={`py-1.5 rounded-md transition ${
                    scope === "team"
                      ? "bg-[var(--bg-muted)] text-[var(--text-primary)]"
                      : "text-[var(--text-muted)]"
                  }`}
                >
                  Team
                </button>
              </div>
            </div>

            <nav className="space-y-0.5 text-xs font-medium">
              {(
                [
                  { id: "language", label: "Language & Appearance", icon: Sliders },
                  { id: "recording", label: "Recording & Privacy", icon: Video },
                  { id: "compliance", label: "Compliance Notification", icon: Bell },
                  { id: "assistants", label: "Assistants", icon: Bot },
                  { id: "ai", label: "AI Settings", icon: MessageSquare },
                  { id: "account", label: "Account & Demo Reset", icon: User },
                ] as const
              ).map((item) => {
                const Icon = item.icon;
                const active = activeNav === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveNav(item.id)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg transition text-left ${
                      active
                        ? "bg-[var(--bg-muted)] text-[var(--text-primary)] font-semibold"
                        : "text-[var(--text-secondary)] hover:bg-[var(--bg-muted)]/60"
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="space-y-1.5 pt-3 border-t border-[var(--border)] text-xs">
            <button
              type="button"
              onClick={() => toast("Refer & earn credits is a simulated demo placeholder.", "info")}
              className="w-full flex items-center gap-2 px-3 py-2 rounded-lg bg-[#2A2054] text-[#C4B5FD] font-semibold"
            >
              <Gift className="w-3.5 h-3.5" />
              <span>Refer and earn $5 each</span>
            </button>
            <div className="flex items-center justify-between px-3 py-1.5 text-[var(--text-muted)]">
              <span className="flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5" /> Security overview
              </span>
              <span className="px-1.5 py-0.5 rounded bg-[#23203A] text-[#A78BFA] text-[10px] font-bold">
                2/3
              </span>
            </div>
          </div>
        </aside>

        {/* Main Settings Content */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Top Search & Feedback Bar */}
          <header className="h-14 px-4 md:px-6 border-b border-[var(--border)] bg-[var(--bg-surface)] flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2 md:hidden">
              <Link href="/" className="p-1.5 rounded-lg hover:bg-[var(--bg-muted)]">
                <ArrowLeft className="w-4 h-4" />
              </Link>
              <span className="text-sm font-semibold">Settings</span>
            </div>

            <div className="relative flex-1 max-w-md mx-auto">
              <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search settings"
                className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] text-xs focus:outline-none focus:ring-2 focus:ring-[#6E4AFF]"
              />
            </div>

            <button
              type="button"
              onClick={() => setFeedbackOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-muted)] transition"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Feedback</span>
            </button>
          </header>

          <div className="flex-1 overflow-y-auto relative">
            <div className="max-w-3xl mx-auto px-4 md:px-8 py-6 space-y-6 pb-16">
              {activeNav === "language" || activeNav === "account" ? (
                <div className="space-y-5">
                  <section className="rounded-2xl border border-[var(--border)] bg-[var(--bg-surface)] p-5 space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="text-sm font-semibold flex items-center gap-2">
                          {dark ? (
                            <Moon className="w-4 h-4 text-[#9F8CFF]" />
                          ) : (
                            <Sun className="w-4 h-4 text-amber-500" />
                          )}
                          Theme Appearance
                        </h3>
                        <p className="text-xs text-[var(--text-muted)] mt-0.5">
                          Switch between Fireflies Light and Dark mode
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={toggleDark}
                        className="px-4 py-2 rounded-xl border border-[var(--border)] text-xs font-semibold hover:bg-[var(--bg-muted)] transition"
                      >
                        {dark ? "Switch to Light Mode" : "Switch to Dark Mode"}
                      </button>
                    </div>
                  </section>

                  <section className="rounded-2xl border border-[var(--border)] bg-[var(--bg-surface)] p-5 space-y-4">
                    <h3 className="text-sm font-semibold">User Profile (Demo)</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-[var(--text-muted)] mb-1">
                          Display Name
                        </label>
                        <input
                          type="text"
                          value={displayName}
                          onChange={(e) => setDisplayName(e.target.value)}
                          className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[var(--text-muted)] mb-1">
                          Email
                        </label>
                        <input
                          type="email"
                          readOnly
                          value="richa@acme.io"
                          className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg-muted)] text-xs text-[var(--text-muted)]"
                        />
                      </div>
                    </div>
                  </section>

                  <section className="rounded-2xl border border-[var(--border)] bg-[var(--bg-surface)] p-5 flex items-center justify-between gap-4">
                    <div>
                      <h3 className="text-sm font-semibold">Reset Sample Data</h3>
                      <p className="text-xs text-[var(--text-muted)] mt-0.5">
                        Restore the 5 initial demo meetings (requires ENABLE_DEMO_RESET=true on
                        backend).
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleResetDemo}
                      disabled={resetting}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--border)] text-xs font-semibold hover:bg-[var(--bg-muted)] disabled:opacity-50 shrink-0"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      {resetting ? "Resetting..." : "Reset Demo"}
                    </button>
                  </section>
                </div>
              ) : (
                <>
                  {/* 1. Recording */}
                  {matchesSearch("recording auto-record calendar capture video language auto-delete") && (
                    <section id="sec-recording" className="space-y-2.5">
                      <h2 className="text-xs font-semibold text-[var(--text-muted)]">Recording</h2>
                      <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-surface)] p-5 space-y-5">
                        <div className="space-y-2.5">
                          <div className="flex items-center justify-between gap-3">
                            <div>
                              <p className="text-sm font-semibold">Auto-record meetings</p>
                              <p className="text-xs text-[var(--text-muted)]">
                                Fireflies notetaker will join and record your calendar events (Demo
                                preference).
                              </p>
                            </div>
                            <button
                              type="button"
                              role="switch"
                              aria-checked={cfg.autoRecord}
                              onClick={() => updateCfg({ autoRecord: !cfg.autoRecord })}
                              className={`w-10 h-6 rounded-full p-0.5 flex items-center transition shrink-0 ${
                                cfg.autoRecord
                                  ? "bg-[#6E4AFF] justify-end"
                                  : "bg-slate-300 dark:bg-zinc-700 justify-start"
                              }`}
                            >
                              <span className="w-5 h-5 rounded-full bg-white shadow" />
                            </button>
                          </div>
                          <select
                            value={cfg.autoRecordRule}
                            onChange={(e) => updateCfg({ autoRecordRule: e.target.value })}
                            className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] text-xs"
                          >
                            <option>Record all calendar events with a meeting link</option>
                            <option>Record only events I host</option>
                            <option>Ask me before joining</option>
                          </select>
                        </div>

                        <div className="flex items-center justify-between gap-3 pt-4 border-t border-[var(--border)]">
                          <div>
                            <p className="text-sm font-semibold flex items-center gap-1.5">
                              Capture meeting video
                              <Crown className="w-3.5 h-3.5 text-[#6E4AFF]" />
                            </p>
                            <p className="text-xs text-[var(--text-muted)]">
                              Capture your meeting screen and shared content as video.
                            </p>
                          </div>
                          <button
                            type="button"
                            role="switch"
                            aria-checked={cfg.captureVideo}
                            onClick={() => updateCfg({ captureVideo: !cfg.captureVideo })}
                            className={`w-10 h-6 rounded-full p-0.5 flex items-center transition shrink-0 ${
                              cfg.captureVideo
                                ? "bg-[#6E4AFF] justify-end"
                                : "bg-slate-300 dark:bg-zinc-700 justify-start"
                            }`}
                          >
                            <span className="w-5 h-5 rounded-full bg-white shadow" />
                          </button>
                        </div>

                        <div className="space-y-2 pt-4 border-t border-[var(--border)]">
                          <p className="text-sm font-semibold">Meeting language</p>
                          <p className="text-xs text-[var(--text-muted)]">
                            For transcripts and summaries.
                          </p>
                          <select
                            value={cfg.meetingLanguage}
                            onChange={(e) => updateCfg({ meetingLanguage: e.target.value })}
                            className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] text-xs"
                          >
                            <option>English (Global)</option>
                            <option>English (US)</option>
                            <option>English (UK)</option>
                            <option>Spanish</option>
                            <option>French</option>
                            <option>German</option>
                          </select>
                        </div>

                        <div className="flex items-center justify-between gap-3 pt-4 border-t border-[var(--border)]">
                          <div>
                            <p className="text-sm font-semibold flex items-center gap-1.5">
                              <Trash2 className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                              Auto-delete meetings
                              <Crown className="w-3.5 h-3.5 text-[#6E4AFF]" />
                            </p>
                            <p className="text-xs text-[var(--text-muted)]">
                              Automatically delete meetings after a set retention period.
                            </p>
                          </div>
                          <button
                            type="button"
                            role="switch"
                            aria-checked={cfg.autoDelete}
                            onClick={() => updateCfg({ autoDelete: !cfg.autoDelete })}
                            className={`w-10 h-6 rounded-full p-0.5 flex items-center transition shrink-0 ${
                              cfg.autoDelete
                                ? "bg-[#6E4AFF] justify-end"
                                : "bg-slate-300 dark:bg-zinc-700 justify-start"
                            }`}
                          >
                            <span className="w-5 h-5 rounded-full bg-white shadow" />
                          </button>
                        </div>
                      </div>
                    </section>
                  )}

                  {/* 2. Privacy & Access */}
                  {matchesSearch("privacy access public meeting auto-request") && (
                    <section id="sec-privacy" className="space-y-2.5">
                      <h2 className="text-xs font-semibold text-[var(--text-muted)]">
                        Privacy &amp; Access
                      </h2>
                      <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-surface)] p-5 space-y-5">
                        <div className="space-y-2">
                          <p className="text-sm font-semibold flex items-center gap-1.5">
                            <Lock className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                            Meeting privacy
                          </p>
                          <p className="text-xs text-[var(--text-muted)]">
                            Defaults apply to all new meetings.
                          </p>
                          <select
                            value={cfg.meetingPrivacy}
                            onChange={(e) => updateCfg({ meetingPrivacy: e.target.value })}
                            className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] text-xs"
                          >
                            <option>Teammates &amp; anyone with link</option>
                            <option>Only meeting participants</option>
                            <option>Private to me</option>
                          </select>
                        </div>

                        <div className="flex items-center justify-between gap-3 pt-4 border-t border-[var(--border)]">
                          <div>
                            <p className="text-sm font-semibold flex items-center gap-1.5">
                              <Globe className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                              Public meeting access
                              <Crown className="w-3.5 h-3.5 text-[#6E4AFF]" />
                            </p>
                            <p className="text-xs text-[var(--text-muted)]">
                              Allow anyone to view public meetings without logging in.
                            </p>
                          </div>
                          <button
                            type="button"
                            role="switch"
                            aria-checked={cfg.publicAccess}
                            onClick={() => updateCfg({ publicAccess: !cfg.publicAccess })}
                            className={`w-10 h-6 rounded-full p-0.5 flex items-center transition shrink-0 ${
                              cfg.publicAccess
                                ? "bg-[#6E4AFF] justify-end"
                                : "bg-slate-300 dark:bg-zinc-700 justify-start"
                            }`}
                          >
                            <span className="w-5 h-5 rounded-full bg-white shadow" />
                          </button>
                        </div>

                        <div className="flex items-center justify-between gap-3 pt-4 border-t border-[var(--border)]">
                          <div>
                            <p className="text-sm font-semibold">Auto-request access</p>
                            <p className="text-xs text-[var(--text-muted)]">
                              Automatically request access to private meetings you attend.
                            </p>
                          </div>
                          <button
                            type="button"
                            role="switch"
                            aria-checked={cfg.autoRequestAccess}
                            onClick={() => updateCfg({ autoRequestAccess: !cfg.autoRequestAccess })}
                            className={`w-10 h-6 rounded-full p-0.5 flex items-center transition shrink-0 ${
                              cfg.autoRequestAccess
                                ? "bg-[#6E4AFF] justify-end"
                                : "bg-slate-300 dark:bg-zinc-700 justify-start"
                            }`}
                          >
                            <span className="w-5 h-5 rounded-full bg-white shadow" />
                          </button>
                        </div>
                      </div>
                    </section>
                  )}

                  {/* 3. Email Notification */}
                  {matchesSearch("email notification recap prep") && (
                    <section id="sec-email" className="space-y-2.5">
                      <h2 className="text-xs font-semibold text-[var(--text-muted)]">
                        Email Notification
                      </h2>
                      <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-surface)] p-5 space-y-5">
                        <div className="space-y-2.5">
                          <p className="text-sm font-semibold flex items-center gap-1.5">
                            <Mail className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                            Meeting recap email
                          </p>
                          <p className="text-xs text-[var(--text-muted)]">
                            Select recap recipients (Simulated demo preference).
                          </p>
                          <select
                            value={cfg.recapRecipients}
                            onChange={(e) => updateCfg({ recapRecipients: e.target.value })}
                            className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] text-xs"
                          >
                            <option>Everyone on the invite</option>
                            <option>Only me</option>
                            <option>Teammates only</option>
                          </select>
                          <p className="text-xs text-[var(--text-muted)] pt-1">What to include</p>
                          <select
                            value={cfg.recapInclude}
                            onChange={(e) => updateCfg({ recapInclude: e.target.value })}
                            className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] text-xs"
                          >
                            <option>Overview</option>
                            <option>Overview &amp; Action Items</option>
                            <option>Full Summary + Transcript Link</option>
                          </select>
                        </div>

                        <div className="space-y-2 pt-4 border-t border-[var(--border)]">
                          <p className="text-sm font-semibold">Meeting-prep email</p>
                          <p className="text-xs text-[var(--text-muted)]">
                            Prep preference 1 hour before recurring meetings.
                          </p>
                          <select
                            value={cfg.prepEmail}
                            onChange={(e) => updateCfg({ prepEmail: e.target.value })}
                            className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] text-xs"
                          >
                            <option>Send to all participants</option>
                            <option>Only me</option>
                            <option>Disabled</option>
                          </select>
                        </div>
                      </div>
                    </section>
                  )}

                  {/* 4. Clip notifications */}
                  {matchesSearch("clip notifications watches comments") && (
                    <section id="sec-clips" className="space-y-2.5">
                      <h2 className="text-xs font-semibold text-[var(--text-muted)]">
                        Clip notifications
                      </h2>
                      <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-surface)] p-5 space-y-4">
                        <div className="flex items-center justify-between gap-3">
                          <div>
                            <p className="text-sm font-semibold">
                              Alert me when someone watches my Clip
                            </p>
                            <p className="text-xs text-[var(--text-muted)]">
                              Get an in-app notification when someone views your Soundbite clip.
                            </p>
                          </div>
                          <button
                            type="button"
                            role="switch"
                            aria-checked={cfg.alertWatchClip}
                            onClick={() => updateCfg({ alertWatchClip: !cfg.alertWatchClip })}
                            className={`w-10 h-6 rounded-full p-0.5 flex items-center transition shrink-0 ${
                              cfg.alertWatchClip
                                ? "bg-[#6E4AFF] justify-end"
                                : "bg-slate-300 dark:bg-zinc-700 justify-start"
                            }`}
                          >
                            <span className="w-5 h-5 rounded-full bg-white shadow" />
                          </button>
                        </div>

                        <div className="flex items-center justify-between gap-3 pt-4 border-t border-[var(--border)]">
                          <div>
                            <p className="text-sm font-semibold">
                              Alert me when someone comments on my Clip
                            </p>
                            <p className="text-xs text-[var(--text-muted)]">
                              Get notified when someone comments on your Soundbite clip.
                            </p>
                          </div>
                          <button
                            type="button"
                            role="switch"
                            aria-checked={cfg.alertCommentClip}
                            onClick={() => updateCfg({ alertCommentClip: !cfg.alertCommentClip })}
                            className={`w-10 h-6 rounded-full p-0.5 flex items-center transition shrink-0 ${
                              cfg.alertCommentClip
                                ? "bg-[#6E4AFF] justify-end"
                                : "bg-slate-300 dark:bg-zinc-700 justify-start"
                            }`}
                          >
                            <span className="w-5 h-5 rounded-full bg-white shadow" />
                          </button>
                        </div>
                      </div>
                    </section>
                  )}

                  {/* 5. Recording Rules */}
                  {matchesSearch("recording rules restriction keywords") && (
                    <section id="sec-rules" className="space-y-2.5">
                      <h2 className="text-xs font-semibold text-[var(--text-muted)]">
                        Recording Rules
                      </h2>
                      <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-surface)] p-5 space-y-5">
                        <div className="space-y-2.5">
                          <p className="text-sm font-semibold">Recording rules</p>
                          <p className="text-xs text-[var(--text-muted)]">
                            Notetaker will record meetings matching these keywords or domains.
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {cfg.recordRules.map((rule) => (
                              <span
                                key={rule}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F1EFFD] dark:bg-[#23203A] text-[#6E4AFF] text-xs font-medium"
                              >
                                {rule}
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateCfg({
                                      recordRules: cfg.recordRules.filter((r) => r !== rule),
                                    })
                                  }
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </span>
                            ))}
                          </div>
                          {addingRecordRule ? (
                            <div className="flex gap-2">
                              <input
                                type="text"
                                value={newRecordRule}
                                onChange={(e) => setNewRecordRule(e.target.value)}
                                placeholder="e.g., Sprint, @acme.io"
                                className="flex-1 px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] text-xs"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  if (newRecordRule.trim()) {
                                    updateCfg({
                                      recordRules: [...cfg.recordRules, newRecordRule.trim()],
                                    });
                                    setNewRecordRule("");
                                  }
                                  setAddingRecordRule(false);
                                }}
                                className="px-3 py-1.5 rounded-lg bg-[#6E4AFF] text-white text-xs font-semibold"
                              >
                                Add
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setAddingRecordRule(true)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] text-xs font-medium hover:border-[#6E4AFF]"
                            >
                              <Plus className="w-3.5 h-3.5" /> Record Rules
                            </button>
                          )}
                        </div>

                        <div className="space-y-2.5 pt-4 border-t border-[var(--border)]">
                          <p className="text-sm font-semibold">Restriction rules</p>
                          <p className="text-xs text-[var(--text-muted)]">
                            Notetaker will skip meetings matching these keywords or domains.
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {cfg.restrictionRules.map((rule) => (
                              <span
                                key={rule}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-500/15 text-rose-500 text-xs font-medium"
                              >
                                {rule}
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateCfg({
                                      restrictionRules: cfg.restrictionRules.filter(
                                        (r) => r !== rule
                                      ),
                                    })
                                  }
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </span>
                            ))}
                          </div>
                          {addingRestrictRule ? (
                            <div className="flex gap-2">
                              <input
                                type="text"
                                value={newRestrictRule}
                                onChange={(e) => setNewRestrictRule(e.target.value)}
                                placeholder="e.g., 1:1, Confidential"
                                className="flex-1 px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] text-xs"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  if (newRestrictRule.trim()) {
                                    updateCfg({
                                      restrictionRules: [
                                        ...cfg.restrictionRules,
                                        newRestrictRule.trim(),
                                      ],
                                    });
                                    setNewRestrictRule("");
                                  }
                                  setAddingRestrictRule(false);
                                }}
                                className="px-3 py-1.5 rounded-lg bg-[#6E4AFF] text-white text-xs font-semibold"
                              >
                                Add
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setAddingRestrictRule(true)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] text-xs font-medium hover:border-[#6E4AFF]"
                            >
                              <Plus className="w-3.5 h-3.5" /> Restriction Rules
                            </button>
                          )}
                        </div>
                      </div>
                    </section>
                  )}

                  {/* 6. Notetaker Preference */}
                  {matchesSearch("notetaker preference name bot") && (
                    <section id="sec-notetaker" className="space-y-2.5">
                      <h2 className="text-xs font-semibold text-[var(--text-muted)]">
                        Notetaker Preference
                      </h2>
                      <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-surface)] p-5 space-y-2.5">
                        <p className="text-sm font-semibold flex items-center gap-1.5">
                          <Bot className="w-4 h-4 text-[var(--text-muted)]" />
                          Notetaker name
                          <Crown className="w-3.5 h-3.5 text-[#6E4AFF]" />
                        </p>
                        <p className="text-xs text-[var(--text-muted)]">
                          Display name for your Fireflies bot (Demo preference).
                        </p>
                        <input
                          type="text"
                          value={cfg.notetakerName}
                          onChange={(e) => updateCfg({ notetakerName: e.target.value })}
                          className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] text-xs"
                        />
                      </div>
                    </section>
                  )}
                </>
              )}
            </div>

            {/* Right Section Anchor Minimap (matching Image 2) */}
            {activeNav === "recording" && (
              <div className="hidden xl:flex fixed right-5 top-1/2 -translate-y-1/2 flex-col gap-1.5 z-20">
                {ANCHORS.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    title={a.label}
                    onClick={() => scrollToAnchor(a.id)}
                    className={`h-1 rounded-full transition-all ${
                      activeAnchor === a.id
                        ? "w-6 bg-[#6E4AFF]"
                        : "w-4 bg-slate-300 dark:bg-zinc-700 hover:bg-[#6E4AFF]/60"
                    }`}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <FeedbackModal open={feedbackOpen} onClose={() => setFeedbackOpen(false)} />
    </div>
  );
}
