"use client";

import React, { useState } from "react";
import { Bot, Moon, RotateCcw, Search, Settings as SettingsIcon, Shield, Sun, User } from "lucide-react";
import AppShell from "@/components/AppShell";
import { useTheme } from "@/components/ThemeContext";
import { useToast } from "@/components/ToastContext";
import { api } from "@/lib/api";

export default function SettingsPage() {
  const { dark, toggleDark } = useTheme();
  const { toast } = useToast();

  const [searchQuery, setSearchQuery] = useState("");
  const [displayName, setDisplayName] = useState("Richa Kadian");
  const [autoRecord, setAutoRecord] = useState(true);
  const [captureVideo, setCaptureVideo] = useState(false);
  const [summaryTemplate, setSummaryTemplate] = useState("General Summary");
  const [meetingLanguage, setMeetingLanguage] = useState("English (Global)");
  const [resetting, setResetting] = useState(false);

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

  const showSection = (keywords: string) =>
    !searchQuery.trim() || keywords.toLowerCase().includes(searchQuery.toLowerCase());

  return (
    <AppShell pageTitle="Settings">
      <div className="flex-1 overflow-y-auto">
        <div className="p-6 md:p-8 max-w-3xl w-full mx-auto space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#F1EFFD] dark:bg-[#23203A] text-[#5B45F8] dark:text-[#9F8CFF] flex items-center justify-center">
                <SettingsIcon className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-[#111827] dark:text-white">Workspace Settings</h1>
                <p className="text-xs text-slate-500 dark:text-zinc-400">
                  Manage your profile, recording preferences, and theme
                </p>
              </div>
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search settings"
                className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-[#E5E7EB] dark:border-[#2A2A32] bg-white dark:bg-[#1A1A20] text-xs focus:outline-none focus:ring-2 focus:ring-[#6E4AFF]"
              />
            </div>
          </div>

          {/* Profile */}
          {showSection("profile user display name email") && (
            <section className="rounded-2xl border border-[#EAECF0] dark:border-[#2A2A32] bg-white dark:bg-[#1A1A20] p-6 space-y-4">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <User className="w-4 h-4 text-[#6E4AFF]" />
                User Profile (Default Logged-in User)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">Display Name</label>
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-lg border border-[#E5E7EB] dark:border-[#2A2A32] bg-[#F9FAFB] dark:bg-[#121216] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">Email</label>
                  <input
                    type="email"
                    readOnly
                    value="richa@acme.io"
                    className="w-full px-3.5 py-2 rounded-lg border border-[#E5E7EB] dark:border-[#2A2A32] bg-slate-100 dark:bg-[#121216] text-sm text-slate-500"
                  />
                </div>
              </div>
            </section>
          )}

          {/* Appearance */}
          {showSection("theme dark light appearance") && (
            <section className="rounded-2xl border border-[#EAECF0] dark:border-[#2A2A32] bg-white dark:bg-[#1A1A20] p-6 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold flex items-center gap-2">
                  {dark ? <Moon className="w-4 h-4 text-[#9F8CFF]" /> : <Sun className="w-4 h-4 text-amber-500" />}
                  Theme Appearance
                </h3>
                <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
                  Switch between Fireflies Light and Dark mode
                </p>
              </div>
              <button
                onClick={toggleDark}
                className="px-4 py-2 rounded-xl border border-[#E5E7EB] dark:border-[#2A2A32] text-xs font-semibold hover:bg-slate-50 dark:hover:bg-[#24242C] transition"
              >
                {dark ? "Switch to Light Mode" : "Switch to Dark Mode"}
              </button>
            </section>
          )}

          {/* Recording & AI Preferences (matching Image 12) */}
          {showSection("recording auto-record video language bot summary") && (
            <section className="rounded-2xl border border-[#EAECF0] dark:border-[#2A2A32] bg-white dark:bg-[#1A1A20] p-6 space-y-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <Bot className="w-4 h-4 text-[#6E4AFF]" />
                  Recording &amp; AI Preferences
                </div>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300">
                  Live Bot Coming Soon
                </span>
              </div>

              <div className="flex items-center justify-between gap-4 py-2 border-b border-[#EAECF0] dark:border-[#24242C]">
                <div>
                  <p className="text-xs font-semibold">Auto-record meetings</p>
                  <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                    Fireflies notetaker will join and record your calendar events (Placeholder).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setAutoRecord((v) => !v)}
                  className={`w-10 h-5 rounded-full transition relative ${
                    autoRecord ? "bg-[#6E4AFF]" : "bg-slate-300 dark:bg-zinc-700"
                  }`}
                  aria-label="Toggle auto-record meetings"
                >
                  <span
                    className={`w-4 h-4 rounded-full bg-white absolute top-0.5 transition ${
                      autoRecord ? "left-5" : "left-0.5"
                    }`}
                  />
                </button>
              </div>

              <div className="flex items-center justify-between gap-4 py-2 border-b border-[#EAECF0] dark:border-[#24242C]">
                <div>
                  <p className="text-xs font-semibold">Capture meeting video</p>
                  <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                    Capture your meeting screen and shared content as video (Placeholder).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setCaptureVideo((v) => !v)}
                  className={`w-10 h-5 rounded-full transition relative ${
                    captureVideo ? "bg-[#6E4AFF]" : "bg-slate-300 dark:bg-zinc-700"
                  }`}
                  aria-label="Toggle capture meeting video"
                >
                  <span
                    className={`w-4 h-4 rounded-full bg-white absolute top-0.5 transition ${
                      captureVideo ? "left-5" : "left-0.5"
                    }`}
                  />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">
                    Default AI Summary Template
                  </label>
                  <select
                    value={summaryTemplate}
                    onChange={(e) => setSummaryTemplate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#E5E7EB] dark:border-[#2A2A32] bg-[#F9FAFB] dark:bg-[#121216] text-sm"
                  >
                    <option>General Summary</option>
                    <option>Sales MEDDIC</option>
                    <option>Engineering Standup</option>
                    <option>1-on-1 Coaching</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">
                    Meeting Language
                  </label>
                  <select
                    value={meetingLanguage}
                    onChange={(e) => setMeetingLanguage(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#E5E7EB] dark:border-[#2A2A32] bg-[#F9FAFB] dark:bg-[#121216] text-sm"
                  >
                    <option>English (Global)</option>
                    <option>English (US)</option>
                    <option>English (UK)</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <span className="text-xs text-slate-400 flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5" />
                  Educational Fireflies.ai clone — authentication is mocked
                </span>
                <button
                  onClick={() => toast("Preferences saved!")}
                  className="px-4 py-2 rounded-xl bg-[#6E4AFF] hover:bg-[#5B45F8] text-white text-xs font-semibold"
                >
                  Save Preferences
                </button>
              </div>
            </section>
          )}

          {/* Demo Data Management */}
          {showSection("demo data reset database seed") && (
            <section className="rounded-2xl border border-[#EAECF0] dark:border-[#2A2A32] bg-white dark:bg-[#1A1A20] p-6 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-semibold">Reset Demo Database</h3>
                <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
                  Restore the 5 default seeded meetings, transcripts, summaries, and action items.
                </p>
              </div>
              <button
                onClick={handleResetDemo}
                disabled={resetting}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#E5E7EB] dark:border-[#2A2A32] text-xs font-semibold hover:bg-slate-50 dark:hover:bg-[#24242C] disabled:opacity-50 transition"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {resetting ? "Resetting..." : "Reset Demo Data"}
              </button>
            </section>
          )}
        </div>
      </div>
    </AppShell>
  );
}
