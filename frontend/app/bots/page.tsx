"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Bot, Filter, Plus, Search, Trash2, X } from "lucide-react";
import AppShell from "@/components/AppShell";
import { FredBotsView } from "@/components/HomeWorkspace";
import { useToast } from "@/components/ToastContext";
import { api } from "@/lib/api";
import type { DemoBot, MeetingListItem } from "@/lib/types";

export default function BotsPage() {
  const { toast } = useToast();
  const [meetings, setMeetings] = useState<MeetingListItem[]>([]);
  const [bots, setBots] = useState<DemoBot[]>([]);
  const [activeTopTab, setActiveTopTab] = useState<"artifacts" | "routines" | "skills">("skills");
  const [searchOpen, setSearchOpen] = useState(false);
  const [botQuery, setBotQuery] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [botName, setBotName] = useState("");
  const [botRole, setBotRole] = useState("Account Executive");
  const [botPrompt, setBotPrompt] = useState("");
  const [savingBot, setSavingBot] = useState(false);

  const loadData = useCallback(() => {
    Promise.all([
      api.listMeetings({ sort: "newest" }).catch(() => [] as MeetingListItem[]),
      api.listBots().catch(() => [] as DemoBot[]),
    ]).then(([mList, bList]) => {
      setMeetings(mList);
      setBots(bList);
    });
  }, []);

  useEffect(() => {
    queueMicrotask(() => loadData());
  }, [loadData]);

  const filteredBots = useMemo(() => {
    const q = botQuery.trim().toLowerCase();
    if (!q) return bots;
    return bots.filter(
      (b) => b.name.toLowerCase().includes(q) || b.role.toLowerCase().includes(q)
    );
  }, [bots, botQuery]);

  const handleCreateBot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!botName.trim() || !botPrompt.trim() || savingBot) return;
    setSavingBot(true);
    try {
      const created = await api.createBot({
        name: botName.trim(),
        role: botRole,
        prompt: botPrompt.trim(),
      });
      setBots((prev) => [created, ...prev]);
      setBotName("");
      setBotPrompt("");
      setCreateOpen(false);
      toast("Demo bot created locally.", "success");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to create bot", "error");
    } finally {
      setSavingBot(false);
    }
  };

  const handleDeleteBot = async (id: number) => {
    try {
      await api.deleteBot(id);
      setBots((prev) => prev.filter((b) => b.id !== id));
      toast("Bot deleted.", "info");
    } catch {
      toast("Failed to delete bot.", "error");
    }
  };

  return (
    <AppShell pageTitle="Bots" compactRail homeHeader hideMobileHeader>
      <div className="flex-1 flex min-h-0 bg-white dark:bg-[#111114]">
        {/* Left Bots Sub-Sidebar (matching app.fireflies.ai/bots) */}
        <aside className="hidden sm:flex w-56 lg:w-60 shrink-0 border-r border-[#EAECF0] dark:border-[#222227] bg-[#FAFAFB] dark:bg-[#0D0D10] flex-col justify-between p-3.5">
          <div className="space-y-4 overflow-y-auto">
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-[#111827] dark:text-white">Bots</span>
                <span className="text-xs text-slate-400">{bots.length}</span>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setCreateOpen(true)}
                className="flex-1 flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E5E7EB] dark:border-[#2A2A30] bg-white dark:bg-[#1B1B20] text-xs font-medium text-[#111827] dark:text-zinc-100 hover:border-[#6E4AFF] transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New bot</span>
              </button>
              <button
                type="button"
                onClick={() => setSearchOpen((o) => !o)}
                aria-label="Search bots"
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-[#1C1C21]"
              >
                <Search className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => toast("Filter by role using the search bar or right panel.", "info")}
                aria-label="Filter bots"
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-[#1C1C21]"
              >
                <Filter className="w-3.5 h-3.5" />
              </button>
            </div>

            {searchOpen && (
              <input
                type="text"
                value={botQuery}
                onChange={(e) => setBotQuery(e.target.value)}
                placeholder="Search bots..."
                className="w-full px-2.5 py-1.5 rounded-lg border border-[#E5E7EB] dark:border-[#2A2A30] bg-white dark:bg-[#16161A] text-xs focus:outline-none focus:border-[#6E4AFF]"
              />
            )}

            {filteredBots.length === 0 ? (
              <div className="py-8 text-center space-y-3">
                <Bot className="w-6 h-6 text-slate-400 mx-auto opacity-60" />
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-[#111827] dark:text-white">
                    No bots yet
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-zinc-400 leading-relaxed">
                    Create a demo bot to handle meeting queries, or start from a template.
                  </p>
                </div>
                <div className="flex items-center justify-center gap-2">
                  <Link
                    href="/voice-agents"
                    className="px-2.5 py-1.5 rounded-lg border border-[#E5E7EB] dark:border-[#2A2A30] bg-white dark:bg-[#1B1B20] text-[11px] font-medium hover:border-[#6E4AFF]"
                  >
                    See templates
                  </Link>
                  <button
                    type="button"
                    onClick={() => setCreateOpen(true)}
                    className="px-2.5 py-1.5 rounded-lg bg-[#6E4AFF] hover:bg-[#5B45F8] text-white text-[11px] font-semibold"
                  >
                    Create bot
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-1.5">
                {filteredBots.map((b) => (
                  <div
                    key={b.id}
                    className="group flex items-center justify-between rounded-lg border border-[#EAECF0] dark:border-[#24242A] bg-white dark:bg-[#16161A] px-2.5 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-[#111827] dark:text-white truncate">
                        {b.name}
                      </p>
                      <p className="text-[10px] text-slate-400 truncate">{b.role} · Demo</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteBot(b.id)}
                      aria-label={`Delete bot ${b.name}`}
                      className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-rose-500 transition"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <Link
            href="/voice-agents"
            className="flex items-center justify-between px-3 py-2 border-t border-[#EAECF0] dark:border-[#222227] pt-3 text-xs text-slate-600 dark:text-zinc-300 hover:text-[#111827] dark:hover:text-white"
          >
            <span>Templates</span>
            <span className="text-[11px] text-slate-400">6</span>
          </Link>
        </aside>

        {/* Center Fred Bots Area */}
        <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
          <div className="flex justify-center pt-4">
            <div className="inline-flex items-center gap-1 rounded-full border border-[#E5E7EB] dark:border-[#27272C] bg-white dark:bg-[#1B1B20] px-2 py-1 text-xs">
              {(["artifacts", "routines", "skills"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveTopTab(tab)}
                  className={`px-3 py-1 rounded-full capitalize font-medium transition ${
                    activeTopTab === tab
                      ? "bg-[#6E4AFF] text-white"
                      : "text-slate-500 dark:text-zinc-400 hover:text-[#111827] dark:hover:text-white"
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          {activeTopTab === "artifacts" ? (
            <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-2">
              <Bot className="w-8 h-8 text-[#6E4AFF] opacity-70" />
              <p className="text-sm font-semibold text-[#111827] dark:text-white">
                Fred Artifacts (Demo)
              </p>
              <p className="text-xs text-slate-500 dark:text-zinc-400 max-w-sm">
                Generated docs and trackers are simulated here. Switch to Skills to run
                transcript-grounded workflows on your SQLite meetings.
              </p>
            </div>
          ) : activeTopTab === "routines" ? (
            <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-2">
              <Bot className="w-8 h-8 text-[#6E4AFF] opacity-70" />
              <p className="text-sm font-semibold text-[#111827] dark:text-white">
                Fred Routines (Simulated)
              </p>
              <p className="text-xs text-slate-500 dark:text-zinc-400 max-w-sm">
                Autonomous scheduled routines are simulated in this demo. Create a local demo bot or
                run Skills on demand.
              </p>
            </div>
          ) : (
            <FredBotsView meetings={meetings} />
          )}
        </div>
      </div>

      {/* Create Local Demo Bot Modal */}
      {createOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          onClick={() => setCreateOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Create Bot"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-[#EAECF0] dark:border-[#27272C] bg-white dark:bg-[#16161A] shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-[#EAECF0] dark:border-[#27272C] flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#111827] dark:text-white">
                Create Demo Bot
              </h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                aria-label="Close create bot modal"
                className="p-1 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateBot} className="p-5 space-y-3.5 text-xs">
              <div className="space-y-1">
                <label className="block font-medium text-[#111827] dark:text-zinc-200">
                  Bot Name
                </label>
                <input
                  type="text"
                  required
                  value={botName}
                  onChange={(e) => setBotName(e.target.value)}
                  placeholder="e.g., Weekly Decision Tracker"
                  className="w-full px-3 py-2 rounded-lg border border-[#E5E7EB] dark:border-[#2A2A30] bg-white dark:bg-[#1D1D22] text-[#111827] dark:text-white focus:outline-none focus:border-[#6E4AFF]"
                />
              </div>
              <div className="space-y-1">
                <label className="block font-medium text-[#111827] dark:text-zinc-200">Role</label>
                <select
                  value={botRole}
                  onChange={(e) => setBotRole(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E5E7EB] dark:border-[#2A2A30] bg-white dark:bg-[#1D1D22] text-[#111827] dark:text-white focus:outline-none focus:border-[#6E4AFF]"
                >
                  <option value="Account Executive">Account Executive</option>
                  <option value="Customer Success">Customer Success</option>
                  <option value="Support">Support</option>
                  <option value="On-call">On-call</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="block font-medium text-[#111827] dark:text-zinc-200">
                  Instructions
                </label>
                <textarea
                  rows={3}
                  required
                  value={botPrompt}
                  onChange={(e) => setBotPrompt(e.target.value)}
                  placeholder="Summarize open commitments and deadlines from meetings."
                  className="w-full px-3 py-2 rounded-lg border border-[#E5E7EB] dark:border-[#2A2A30] bg-white dark:bg-[#1D1D22] text-[#111827] dark:text-white focus:outline-none focus:border-[#6E4AFF] resize-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="px-3.5 py-2 rounded-lg text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-[#222228]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingBot}
                  className="px-4 py-2 rounded-lg bg-[#6E4AFF] hover:bg-[#5B45F8] text-white font-semibold"
                >
                  {savingBot ? "Saving..." : "Create Bot"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
