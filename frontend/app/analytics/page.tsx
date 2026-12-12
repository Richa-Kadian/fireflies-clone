"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { BarChart3, CheckCircle2, Clock, Sparkles, Star, TrendingUp, Users, X } from "lucide-react";
import AppShell from "@/components/AppShell";
import { useToast } from "@/components/ToastContext";
import { api } from "@/lib/api";
import type { MeetingListItem } from "@/lib/types";

export default function AnalyticsPage() {
  const { toast } = useToast();
  const [meetings, setMeetings] = useState<MeetingListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [upgradeOpen, setUpgradeOpen] = useState(true);

  useEffect(() => {
    api
      .listMeetings()
      .then(setMeetings)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const totalMeetings = meetings.length;
  const totalMinutes = Math.round(
    meetings.reduce((acc, m) => acc + (m.duration_seconds || 0), 0) / 60
  );
  const totalActionItems = meetings.reduce((acc, m) => acc + m.action_items_count, 0);
  const completedActionItems = meetings.reduce(
    (acc, m) => acc + m.completed_action_items_count,
    0
  );
  const completionPct =
    totalActionItems > 0 ? Math.round((completedActionItems / totalActionItems) * 100) : 0;

  const hostCounts = new Map<string, number>();
  const tagCounts = new Map<string, number>();
  for (const m of meetings) {
    hostCounts.set(m.host_name, (hostCounts.get(m.host_name) || 0) + 1);
    for (const t of m.tags) {
      tagCounts.set(t.name, (tagCounts.get(t.name) || 0) + 1);
    }
  }

  return (
    <AppShell pageTitle="Analytics" hideMobileHeader>
      <div className="relative flex-1 overflow-y-auto bg-[var(--bg-canvas)]">
        {/* Underlying Local Demo Analytics (blurred & dimmed when Upgrade modal is open) */}
        <div
          className={`max-w-3xl mx-auto px-4 py-4 md:py-8 space-y-5 transition duration-200 ${
            upgradeOpen ? "blur-md opacity-30 pointer-events-none select-none" : ""
          }`}
        >
          {/* Mobile Header */}
          <div className="md:hidden flex items-center justify-between">
            <h1 className="text-xl font-bold text-[var(--text-primary)]">Analytics</h1>
            <Link
              href="/profile?from=%2Fanalytics"
              aria-label="Open Profile"
              className="w-8 h-8 rounded-lg bg-[#EC4899] text-white font-bold text-xs flex items-center justify-center"
            >
              R
            </Link>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                Workspace Intelligence (Local Demo)
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Derived directly from your SQLite meetings &amp; action items
              </p>
            </div>
            <button
              type="button"
              onClick={() => setUpgradeOpen(true)}
              className="px-3 py-1.5 rounded-lg bg-[#F1EFFD] dark:bg-[#23203A] text-[#6E4AFF] text-xs font-semibold"
            >
              Pro Preview
            </button>
          </div>

          {/* KPI Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-2xl border border-[#EAECF0] dark:border-[#2A2A32] bg-white dark:bg-[#1A1A20] p-4 space-y-1">
              <div className="flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
                <BarChart3 className="w-3.5 h-3.5 text-[#6E4AFF]" />
                Meetings
              </div>
              <p className="text-2xl font-bold text-[var(--text-primary)]">
                {loading ? "—" : totalMeetings}
              </p>
            </div>

            <div className="rounded-2xl border border-[#EAECF0] dark:border-[#2A2A32] bg-white dark:bg-[#1A1A20] p-4 space-y-1">
              <div className="flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
                <Clock className="w-3.5 h-3.5 text-[#06B6D4]" />
                Duration
              </div>
              <p className="text-2xl font-bold text-[var(--text-primary)]">
                {loading ? "—" : `${totalMinutes}m`}
              </p>
            </div>

            <div className="rounded-2xl border border-[#EAECF0] dark:border-[#2A2A32] bg-white dark:bg-[#1A1A20] p-4 space-y-1">
              <div className="flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                Tasks Done
              </div>
              <p className="text-2xl font-bold text-[var(--text-primary)]">
                {loading ? "—" : `${completionPct}%`}
              </p>
            </div>

            <div className="rounded-2xl border border-[#EAECF0] dark:border-[#2A2A32] bg-white dark:bg-[#1A1A20] p-4 space-y-1">
              <div className="flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
                <TrendingUp className="w-3.5 h-3.5 text-[#F97316]" />
                Action Items
              </div>
              <p className="text-2xl font-bold text-[var(--text-primary)]">
                {loading ? "—" : totalActionItems}
              </p>
            </div>
          </div>

          {/* Host Breakdown & Topics */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-2xl border border-[#EAECF0] dark:border-[#2A2A32] bg-white dark:bg-[#1A1A20] p-4 space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <Users className="w-4 h-4 text-[#6E4AFF]" />
                Meetings by Host
              </div>
              {hostCounts.size === 0 ? (
                <p className="text-xs text-[var(--text-muted)]">No host data yet.</p>
              ) : (
                <div className="space-y-2.5">
                  {Array.from(hostCounts.entries()).map(([host, count]) => {
                    const pct = totalMeetings > 0 ? Math.round((count / totalMeetings) * 100) : 0;
                    return (
                      <div key={host} className="space-y-1 text-xs">
                        <div className="flex justify-between">
                          <span className="font-medium text-[var(--text-primary)]">{host}</span>
                          <span className="text-[var(--text-muted)]">
                            {count} ({pct}%)
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-[var(--bg-muted)] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#6E4AFF]"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-[#EAECF0] dark:border-[#2A2A32] bg-white dark:bg-[#1A1A20] p-4 space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <Sparkles className="w-4 h-4 text-[#EC4899]" />
                Tracked Topics &amp; Tags
              </div>
              {tagCounts.size === 0 ? (
                <p className="text-xs text-[var(--text-muted)]">No tags recorded yet.</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {Array.from(tagCounts.entries()).map(([tag, count]) => (
                    <span
                      key={tag}
                      className="px-2.5 py-1 rounded-full border border-[var(--border)] bg-[var(--bg-subtle)] text-xs font-medium"
                    >
                      #{tag} · {count}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Opaque Centered Upgrade Card Matching Original Fireflies Analytics Gate */}
        {upgradeOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-4"
            onClick={() => setUpgradeOpen(false)}
            role="dialog"
            aria-modal="true"
            aria-label="Unlock Deal Intelligence & Team Analytics"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-sm rounded-2xl border border-[#EAECF0] dark:border-[#2C2C36] bg-white dark:bg-[#1A1A20] shadow-2xl px-6 py-8 text-center space-y-5"
            >
              <button
                type="button"
                onClick={() => setUpgradeOpen(false)}
                aria-label="Dismiss upgrade modal"
                className="absolute top-3.5 right-3.5 p-1.5 rounded-full text-slate-400 hover:bg-slate-100 dark:hover:bg-[#262630] transition"
              >
                <X className="w-4 h-4" />
              </button>

              {/* Golden Star Icon with Soft Glow */}
              <div className="flex justify-center pt-1">
                <div className="w-12 h-12 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center ring-8 ring-amber-200/60 dark:ring-amber-400/20 shadow-[0_0_24px_rgba(251,191,36,0.45)]">
                  <Star className="w-6 h-6 fill-slate-950" />
                </div>
              </div>

              <div className="space-y-2">
                <h3 className="text-xl font-bold tracking-tight text-[#111827] dark:text-white leading-snug">
                  Unlock Deal Intelligence &amp; Team Analytics
                </h3>
                <p className="text-xs text-slate-500 dark:text-zinc-400 leading-relaxed">
                  Upgrade to business plan or above to access it.
                </p>
              </div>

              <div className="space-y-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    toast("Educational demo — billing and upgrades are simulated.", "info");
                    setUpgradeOpen(false);
                  }}
                  className="w-full py-2.5 px-5 rounded-xl bg-[#6E4AFF] hover:bg-[#5B45F8] text-white text-sm font-semibold shadow-sm transition"
                >
                  Upgrade now
                </button>
                <button
                  type="button"
                  onClick={() => setUpgradeOpen(false)}
                  className="w-full py-2 px-4 rounded-xl border border-[#EAECF0] dark:border-[#2C2C36] text-xs font-medium text-slate-600 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-[#24242C] transition"
                >
                  Explore Local Demo Analytics
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
