"use client";

import React, { useMemo, useState } from "react";
import { Calendar, ChevronRight, Cloud, Infinity as InfinityIcon, MessageSquare, Puzzle, Search, Video, Zap } from "lucide-react";
import AppShell from "@/components/AppShell";
import { useToast } from "@/components/ToastContext";

const INTEGRATIONS = [
  {
    name: "ActiveCampaign",
    vendor: "Fireflies",
    category: "CRM",
    description: "Sync Fireflies meeting notes to ActiveCampaign CRM and keep your contacts and companies updated.",
    icon: ChevronRight,
    color: "text-blue-500 bg-blue-50 dark:bg-blue-950/60",
  },
  {
    name: "Activepieces",
    vendor: "Activepieces",
    category: "Automation",
    description: "Activepieces offers a no-code integration with Fireflies.ai, enabling users to automate post-meeting workflows.",
    icon: Zap,
    color: "text-[#8B5CF6] bg-purple-50 dark:bg-purple-950/60",
  },
  {
    name: "Affinity",
    vendor: "Fireflies",
    category: "CRM",
    description: "Automatically sync meeting notes and tasks to the relevant contacts and companies in Affinity.",
    icon: InfinityIcon,
    color: "text-blue-400 bg-sky-50 dark:bg-sky-950/60",
  },
  {
    name: "Zoom",
    vendor: "Fireflies",
    category: "Video Conferencing",
    description: "Automatically join scheduled Zoom calls and record transcripts.",
    icon: Video,
    color: "text-blue-600 bg-blue-50 dark:bg-blue-950/60",
  },
  {
    name: "Google Meet",
    vendor: "Fireflies",
    category: "Video Conferencing",
    description: "Capture Google Meet audio and sync notes to Google Docs.",
    icon: Video,
    color: "text-emerald-600 bg-emerald-50 dark:bg-emerald-950/60",
  },
  {
    name: "Google Calendar",
    vendor: "Fireflies",
    category: "Calendar",
    description: "Auto-detect upcoming meetings and dispatch the Fireflies bot.",
    icon: Calendar,
    color: "text-amber-600 bg-amber-50 dark:bg-amber-950/60",
  },
  {
    name: "Slack",
    vendor: "Fireflies",
    category: "Team Messaging",
    description: "Post AI meeting recaps and action items to Slack channels.",
    icon: MessageSquare,
    color: "text-purple-600 bg-purple-50 dark:bg-purple-950/60",
  },
  {
    name: "Salesforce CRM",
    vendor: "Fireflies",
    category: "CRM",
    description: "Log call summaries and next steps directly to Salesforce records.",
    icon: Cloud,
    color: "text-sky-600 bg-sky-50 dark:bg-sky-950/60",
  },
  {
    name: "HubSpot",
    vendor: "Fireflies",
    category: "CRM",
    description: "Sync customer call notes and deal insights into HubSpot.",
    icon: Cloud,
    color: "text-orange-600 bg-orange-50 dark:bg-orange-950/60",
  },
];

export default function IntegrationsPage() {
  const { toast } = useToast();
  const [tab, setTab] = useState<"discover" | "connected">("discover");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");

  const filtered = useMemo(() => {
    if (tab === "connected") return [];
    return INTEGRATIONS.filter((item) => {
      const matchCat = category === "All" || item.category === category;
      const matchQ =
        !query.trim() ||
        item.name.toLowerCase().includes(query.toLowerCase()) ||
        item.description.toLowerCase().includes(query.toLowerCase());
      return matchCat && matchQ;
    });
  }, [tab, query, category]);

  return (
    <AppShell pageTitle="Integrations">
      <div className="flex-1 overflow-y-auto">
        <div className="p-6 md:p-8 max-w-5xl w-full mx-auto space-y-6">
          {/* Header & Discover/Connected Tabs (matching Image 11) */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#EAECF0] dark:border-[#24242C] pb-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#F1EFFD] dark:bg-[#23203A] text-[#5B45F8] dark:text-[#9F8CFF] flex items-center justify-center">
                <Puzzle className="w-4 h-4" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-[#111827] dark:text-white">Integrations</h1>
                <p className="text-xs text-slate-500 dark:text-zinc-400">
                  Connect calendars, video conferencing, and CRM tools (Coming Soon)
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4 text-xs font-semibold">
              <button
                onClick={() => setTab("discover")}
                className={`pb-2 border-b-2 transition ${
                  tab === "discover"
                    ? "border-[#6E4AFF] text-[#5B45F8] dark:text-white"
                    : "border-transparent text-slate-500 dark:text-zinc-400"
                }`}
              >
                Discover
              </button>
              <button
                onClick={() => setTab("connected")}
                className={`pb-2 border-b-2 transition ${
                  tab === "connected"
                    ? "border-[#6E4AFF] text-[#5B45F8] dark:text-white"
                    : "border-transparent text-slate-500 dark:text-zinc-400"
                }`}
              >
                Connected (0)
              </button>
            </div>
          </div>

          {/* Search & Category Filter */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[200px] max-w-sm">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search integrations..."
                className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-[#E5E7EB] dark:border-[#2A2A32] bg-white dark:bg-[#1A1A20] text-xs focus:outline-none focus:ring-2 focus:ring-[#6E4AFF]"
              />
            </div>

            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-[#E5E7EB] dark:border-[#2A2A32] bg-white dark:bg-[#1A1A20] text-xs font-medium"
            >
              <option value="All">All Categories</option>
              <option value="CRM">CRM</option>
              <option value="Automation">Automation</option>
              <option value="Video Conferencing">Video Conferencing</option>
              <option value="Calendar">Calendar</option>
              <option value="Team Messaging">Team Messaging</option>
            </select>
          </div>

          {filtered.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#EAECF0] dark:border-[#2A2A32] bg-white dark:bg-[#1A1A20] p-12 text-center text-sm text-slate-500 dark:text-zinc-400">
              {tab === "connected"
                ? "No integrations connected yet. All third-party OAuth integrations are Coming Soon."
                : "No matching integrations found."}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filtered.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.name}
                    className="rounded-2xl border border-[#EAECF0] dark:border-[#2A2A32] bg-white dark:bg-[#1A1A20] p-5 flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${item.color}`}>
                          <Icon className="w-5 h-5" />
                        </div>
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300">
                          Coming Soon
                        </span>
                      </div>
                      <h3 className="text-base font-semibold text-[#111827] dark:text-white">
                        {item.name}
                      </h3>
                      <p className="text-[11px] font-medium text-slate-400 mb-1.5">
                        {item.vendor} · {item.category}
                      </p>
                      <p className="text-xs text-slate-600 dark:text-zinc-400 leading-relaxed">
                        {item.description}
                      </p>
                    </div>

                    <button
                      onClick={() => toast(`${item.name} integration is coming soon!`, "info")}
                      className="w-full py-2 rounded-xl border border-[#E5E7EB] dark:border-[#2A2A32] text-xs font-semibold text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-[#24242C] transition"
                    >
                      Connect {item.name}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
