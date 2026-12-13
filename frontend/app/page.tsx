"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowUpDown,
  Bot,
  CheckSquare,
  ChevronRight,
  Filter,
  FolderOpen,
  Hash,
  MessageSquare,
  Plus,
  Search,
  Trash2,
  Upload,
  Users,
  X,
} from "lucide-react";
import AppShell from "@/components/AppShell";
import CreateMeetingModal from "@/components/CreateMeetingModal";
import DeleteMeetingModal from "@/components/DeleteMeetingModal";
import FeedbackModal from "@/components/FeedbackModal";
import { useToast } from "@/components/ToastContext";
import { api } from "@/lib/api";
import { formatDuration, getInitials } from "@/lib/format";
import type { MeetingListItem } from "@/lib/types";

const CHANNELS = ["Product", "Sales", "Engineering", "Design", "Customer Success"];

function formatDateGroupHeader(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfItem = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const diffDays = Math.round((startOfToday.getTime() - startOfItem.getTime()) / 86400000);
  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  return d.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

function formatTimeOnly(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
}

function formatWeekRangeHeader(iso: string): string {
  const d = new Date(iso);
  const start = new Date(d);
  start.setDate(d.getDate() - d.getDay());
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  const fmt = (x: Date) =>
    x.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  return `${fmt(start)} – ${fmt(end)}`;
}

function MeetingsLibraryContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { toast } = useToast();

  const urlTag = searchParams.get("tag") || "";
  const [channelQuery, setChannelQuery] = useState("");
  const [viewFilter, setViewFilter] = useState<"all" | "mine" | "shared" | "uploads">("all");
  const [feedbackOpen, setFeedbackOpen] = useState(false);

  const [meetings, setMeetings] = useState<MeetingListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [participantFilter, setParticipantFilter] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [sort, setSort] = useState<"newest" | "oldest" | "duration_desc">("newest");
  const [showFilters, setShowFilters] = useState(false);

  const [createOpen, setCreateOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<MeetingListItem | null>(null);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [channelSheetOpen, setChannelSheetOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  const toggleSelectMeeting = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleSelectGroup = (ids: number[]) => {
    const allSelected = ids.every((id) => selectedIds.includes(id));
    setSelectedIds((prev) =>
      allSelected ? prev.filter((id) => !ids.includes(id)) : Array.from(new Set([...prev, ...ids]))
    );
  };

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    const count = selectedIds.length;
    await Promise.all(selectedIds.map((id) => api.deleteMeeting(id).catch(() => {})));
    setMeetings((prev) => prev.filter((m) => !selectedIds.includes(m.id)));
    setSelectedIds([]);
    toast(`Deleted ${count} selected meeting${count === 1 ? "" : "s"}`);
  };

  const fetchMeetings = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.listMeetings({
        search: search || undefined,
        participant: participantFilter || undefined,
        tag: urlTag || undefined,
        date_from: dateFrom || undefined,
        date_to: dateTo || undefined,
        sort,
      });
      setMeetings(data);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to load meetings", "error");
    } finally {
      setLoading(false);
    }
  }, [search, participantFilter, urlTag, dateFrom, dateTo, sort, toast]);

  useEffect(() => {
    const t = setTimeout(() => {
      fetchMeetings();
    }, 180);
    return () => clearTimeout(t);
  }, [fetchMeetings]);

  const filteredMeetings = useMemo(() => {
    if (viewFilter === "mine") {
      return meetings.filter(
        (m) =>
          m.host_name.toLowerCase().includes("richa") ||
          m.host_name.toLowerCase().includes("alex")
      );
    }
    if (viewFilter === "shared") {
      return meetings.filter(
        (m) =>
          !m.host_name.toLowerCase().includes("richa") &&
          !m.host_name.toLowerCase().includes("alex")
      );
    }
    if (viewFilter === "uploads") {
      return meetings.filter(
        (m) =>
          m.platform.toLowerCase().includes("upload") ||
          m.platform.toLowerCase().includes("recording")
      );
    }
    return meetings;
  }, [meetings, viewFilter]);

  const groupedByDate = useMemo(() => {
    const groups: { dateLabel: string; items: MeetingListItem[] }[] = [];
    const map = new Map<string, MeetingListItem[]>();
    for (const m of filteredMeetings) {
      const label = formatDateGroupHeader(m.date);
      if (!map.has(label)) {
        const arr: MeetingListItem[] = [];
        map.set(label, arr);
        groups.push({ dateLabel: label, items: arr });
      }
      map.get(label)!.push(m);
    }
    return groups;
  }, [filteredMeetings]);

  const groupedByWeek = useMemo(() => {
    const groups: { weekLabel: string; items: MeetingListItem[] }[] = [];
    const map = new Map<string, MeetingListItem[]>();
    for (const m of filteredMeetings) {
      const label = formatWeekRangeHeader(m.date);
      if (!map.has(label)) {
        const arr: MeetingListItem[] = [];
        map.set(label, arr);
        groups.push({ weekLabel: label, items: arr });
      }
      map.get(label)!.push(m);
    }
    return groups;
  }, [filteredMeetings]);

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    await api.deleteMeeting(deleteTarget.id);
    toast(`Deleted "${deleteTarget.title}"`);
    setMeetings((prev) => prev.filter((m) => m.id !== deleteTarget.id));
  };

  const clearAllFilters = () => {
    setSearch("");
    setParticipantFilter("");
    setDateFrom("");
    setDateTo("");
    setViewFilter("all");
    setSort("newest");
    setSelectedIds([]);
    if (urlTag || window.location.search) {
      router.replace("/");
    }
  };

  const hasActiveFilters = Boolean(
    search ||
      participantFilter ||
      dateFrom ||
      dateTo ||
      urlTag ||
      viewFilter !== "all" ||
      sort !== "newest"
  );

  const filteredChannels = CHANNELS.filter((c) =>
    c.toLowerCase().includes(channelQuery.trim().toLowerCase())
  );

  return (
    <AppShell
      onMeetingCreated={() => fetchMeetings()}
      compactRail
      pageTitle="Meetings"
      hideMobileHeader
    >
      {/* Mobile Notebook Header + Week-Grouped List + Bottom Channel Selector */}
      <div className="md:hidden flex-1 flex flex-col min-h-0 bg-[var(--bg-canvas)]">
        <div className="px-4 pt-4 pb-3 bg-[var(--bg-surface)] border-b border-[var(--border)] space-y-2.5">
          <div className="flex items-center justify-between gap-3">
            <h1 className="text-xl font-bold text-[var(--text-primary)]">Notebook</h1>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setMobileSearchOpen((o) => !o)}
                aria-label="Search notebook"
                className="p-2 rounded-xl text-[var(--text-secondary)] hover:bg-[var(--bg-muted)]"
              >
                <Search className="w-5 h-5" />
              </button>
              <Link
                href="/profile?from=%2F"
                aria-label="Open Profile"
                className="w-8 h-8 rounded-lg bg-[#EC4899] text-white font-bold text-xs flex items-center justify-center shrink-0"
              >
                R
              </Link>
            </div>
          </div>

          {mobileSearchOpen && (
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search title, participant, or transcript..."
                className="flex-1 px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] text-xs focus:outline-none focus:ring-2 focus:ring-[#6E4AFF]"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="p-2 text-slate-400"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          )}

          {/* Mobile All | Hosted | Shared toggle */}
          <div className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] p-0.5 text-xs font-medium">
            {(
              [
                { id: "all", label: "All" },
                { id: "mine", label: "Hosted" },
                { id: "shared", label: "Shared" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setViewFilter(opt.id)}
                className={`px-3 py-1 rounded-md transition ${
                  viewFilter === opt.id
                    ? "bg-[var(--bg-surface)] text-[#6E4AFF] font-semibold shadow-2xs"
                    : "text-[var(--text-muted)]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-4">
          {loading ? (
            <div className="space-y-2.5">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-16 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border)] animate-pulse"
                />
              ))}
            </div>
          ) : filteredMeetings.length === 0 ? (
            <div className="py-12 text-center space-y-3">
              <p className="text-sm font-medium text-[var(--text-primary)]">No meetings found</p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="px-3.5 py-1.5 rounded-lg border border-[var(--border)] text-xs font-medium"
                >
                  Clear filters
                </button>
              )}
            </div>
          ) : (
            groupedByWeek.map((group) => (
              <div key={group.weekLabel} className="space-y-1.5">
                <p className="text-xs font-semibold text-[var(--text-muted)] px-0.5">
                  {group.weekLabel} · {group.items.length}{" "}
                  {group.items.length === 1 ? "Meeting" : "Meetings"}
                </p>
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-surface)] divide-y divide-[var(--border)] overflow-hidden">
                  {group.items.map((m) => (
                    <Link
                      key={m.id}
                      href={`/meetings/${m.id}?from=notebook`}
                      className="flex items-center gap-3 px-3.5 py-3 hover:bg-[var(--bg-muted)]/60 transition"
                    >
                      <div className="w-9 h-9 rounded-xl bg-[#EC4899]/15 text-[#EC4899] font-bold text-xs flex items-center justify-center shrink-0">
                        {getInitials(m.host_name)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-[var(--text-primary)] truncate">
                          {m.title}
                        </p>
                        <p className="text-xs text-[var(--text-muted)] truncate mt-0.5">
                          {m.host_name} · {formatTimeOnly(m.date)} ·{" "}
                          {formatDuration(m.duration_seconds)}
                        </p>
                      </div>
                      <ChevronRight className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
                    </Link>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Bottom Channel Selector Bar */}
        <div className="px-4 py-2.5 bg-[var(--bg-surface)] border-t border-[var(--border)] flex items-center justify-between text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <Hash className="w-3.5 h-3.5 text-[#6E4AFF] shrink-0" />
            <span className="font-medium text-[var(--text-primary)] truncate">
              {urlTag ? `Channel: ${urlTag}` : "All Channels"}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setChannelSheetOpen(true)}
            className="px-2.5 py-1 rounded-lg bg-[#F1EFFD] dark:bg-[#23203A] text-[#6E4AFF] font-semibold shrink-0"
          >
            Change
          </button>
        </div>
      </div>

      {/* Desktop Notebook Layout */}
      <div className="hidden md:flex flex-1 min-h-0">
        {/* Fireflies Secondary Channels Rail (matching notebook_3.png) */}
        <aside className="hidden lg:flex w-56 shrink-0 border-r border-[#EAECF0] dark:border-[#24242C] bg-white dark:bg-[#141418] flex-col p-3 gap-4">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={channelQuery}
              onChange={(e) => setChannelQuery(e.target.value)}
              placeholder="Search channels"
              className="w-full pl-8 pr-2.5 py-1.5 rounded-lg border border-[#E5E7EB] dark:border-[#2A2A32] bg-[#F9FAFB] dark:bg-[#1A1A20] text-xs focus:outline-none focus:ring-2 focus:ring-[#6E4AFF]"
            />
          </div>

          <div className="space-y-0.5">
            <button
              onClick={() => {
                setViewFilter("mine");
                if (urlTag) router.push("/");
              }}
              className={`w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition ${
                viewFilter === "mine" && !urlTag
                  ? "bg-[#F1EFFD] dark:bg-indigo-950/60 text-[#5B45F8] dark:text-indigo-300"
                  : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              }`}
            >
              <Hash className="w-3.5 h-3.5" />
              My Meetings
            </button>
            <button
              onClick={() => {
                setViewFilter("all");
                if (urlTag) router.push("/");
              }}
              className={`w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition ${
                viewFilter === "all" && !urlTag
                  ? "bg-[#F1EFFD] dark:bg-indigo-950/60 text-[#5B45F8] dark:text-indigo-300"
                  : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              }`}
            >
              <FolderOpen className="w-3.5 h-3.5" />
              All Meetings
            </button>
            <button
              onClick={() => {
                setViewFilter("uploads");
                if (urlTag) router.push("/");
              }}
              className={`w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition ${
                viewFilter === "uploads" && !urlTag
                  ? "bg-[#F1EFFD] dark:bg-indigo-950/60 text-[#5B45F8] dark:text-indigo-300"
                  : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              }`}
            >
              <Upload className="w-3.5 h-3.5" />
              Uploads
            </button>
          </div>

          <div className="pt-2 border-t border-[#EAECF0] dark:border-slate-800">
            <div className="flex items-center justify-between px-2 mb-1.5">
              <span className="text-[11px] font-semibold text-slate-500">All channels</span>
              <button
                onClick={() => setCreateOpen(true)}
                className="text-slate-400 hover:text-[#5B45F8]"
                title="Add meeting with channel tag"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="space-y-0.5">
              {filteredChannels.map((ch) => {
                const active = urlTag.toLowerCase() === ch.toLowerCase();
                return (
                  <Link
                    key={ch}
                    href={`/?tag=${encodeURIComponent(ch)}`}
                    className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium transition ${
                      active
                        ? "bg-[#F1EFFD] dark:bg-indigo-950/60 text-[#5B45F8] dark:text-indigo-300"
                        : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                    }`}
                  >
                    <Hash className="w-3.5 h-3.5 text-slate-400" />
                    <span className="truncate">{ch}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        </aside>

        {/* Main Notebook List */}
        <div className="flex-1 min-w-0 overflow-y-auto p-5 md:p-6 max-w-5xl mx-auto w-full space-y-5">
          {/* Toolbar matching Image 2 (Hosted | Shared + Filters + Search + Sort) */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
              <div className="inline-flex rounded-lg border border-[#E5E7EB] dark:border-[#2A2A32] bg-white dark:bg-[#1A1A20] p-0.5 text-xs font-medium">
                <button
                  type="button"
                  onClick={() => setViewFilter("all")}
                  className={`px-2.5 py-1 rounded-md transition ${
                    viewFilter === "all" || viewFilter === "uploads"
                      ? "bg-[#F1EFFD] dark:bg-[#23203A] text-[#5B45F8] dark:text-white"
                      : "text-slate-500 dark:text-zinc-400"
                  }`}
                >
                  All
                </button>
                <button
                  type="button"
                  onClick={() => setViewFilter("mine")}
                  className={`px-2.5 py-1 rounded-md transition ${
                    viewFilter === "mine"
                      ? "bg-[#F1EFFD] dark:bg-[#23203A] text-[#5B45F8] dark:text-white"
                      : "text-slate-500 dark:text-zinc-400"
                  }`}
                >
                  Hosted
                </button>
                <button
                  type="button"
                  onClick={() => setViewFilter("shared")}
                  className={`px-2.5 py-1 rounded-md transition ${
                    viewFilter === "shared"
                      ? "bg-[#F1EFFD] dark:bg-[#23203A] text-[#5B45F8] dark:text-white"
                      : "text-slate-500 dark:text-zinc-400"
                  }`}
                >
                  Shared
                </button>
              </div>

              <button
                type="button"
                onClick={() => setShowFilters((s) => !s)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition ${
                  showFilters || participantFilter || dateFrom || dateTo
                    ? "border-[#6E4AFF] bg-[#F1EFFD] dark:bg-[#23203A] text-[#5B45F8] dark:text-[#9F8CFF]"
                    : "border-[#E5E7EB] dark:border-[#2A2A32] bg-white dark:bg-[#1A1A20] text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-[#24242C]"
                }`}
              >
                <Filter className="w-3.5 h-3.5" />
                Filters
              </button>

              <div className="relative flex-1 max-w-sm">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filter by title, participant, or transcript..."
                  className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-[#E5E7EB] dark:border-[#2A2A32] bg-white dark:bg-[#1A1A20] text-xs focus:outline-none focus:ring-2 focus:ring-[#6E4AFF]"
                />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="relative flex items-center">
                <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 pointer-events-none" />
                <select
                  value={sort}
                  onChange={(e) => setSort(e.target.value as "newest" | "oldest" | "duration_desc")}
                  className="pl-7 pr-3 py-1.5 rounded-lg border border-[#E5E7EB] dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-[#5B45F8]"
                  aria-label="Sort meetings"
                >
                  <option value="newest">Newest First</option>
                  <option value="oldest">Oldest First</option>
                  <option value="duration_desc">Longest Duration</option>
                </select>
              </div>
            </div>
          </div>

          {showFilters && (
            <div className="rounded-xl border border-[#EAECF0] dark:border-slate-800 bg-white dark:bg-slate-900 p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">
                  Participant Name
                </label>
                <input
                  type="text"
                  value={participantFilter}
                  onChange={(e) => setParticipantFilter(e.target.value)}
                  placeholder="e.g., Sarah Chen"
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-[#F9FAFB] dark:bg-slate-950 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">
                  From Date
                </label>
                <input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-[#F9FAFB] dark:bg-slate-950 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">
                  To Date
                </label>
                <input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-[#F9FAFB] dark:bg-slate-950 text-xs"
                />
              </div>
              <div className="sm:col-span-3 flex justify-end">
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="text-xs font-medium text-slate-500 hover:text-[#5B45F8] underline"
                >
                  Reset filters
                </button>
              </div>
            </div>
          )}

          {hasActiveFilters && (
            <div className="flex flex-wrap items-center gap-2">
              {urlTag && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-[#F1EFFD] dark:bg-indigo-950 text-[#5B45F8] dark:text-indigo-300">
                  #{urlTag}
                  <button onClick={() => router.push("/")} aria-label="Clear tag filter">
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}
              <button
                onClick={clearAllFilters}
                className="text-xs text-slate-500 hover:text-[#5B45F8] underline"
              >
                Reset filters
              </button>
            </div>
          )}

          {selectedIds.length > 0 && (
            <div className="rounded-xl border border-[#6E4AFF]/40 bg-[#F1EFFD] dark:bg-[#23203A] px-4 py-2.5 flex items-center justify-between text-xs">
              <span className="font-semibold text-[#5B45F8] dark:text-[#9F8CFF]">
                {selectedIds.length} meeting{selectedIds.length === 1 ? "" : "s"} selected
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedIds([])}
                  className="px-2.5 py-1 rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] text-[var(--text-secondary)] font-medium"
                >
                  Clear
                </button>
                <button
                  type="button"
                  onClick={handleBulkDelete}
                  className="px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-semibold"
                >
                  Delete Selected
                </button>
              </div>
            </div>
          )}

          {/* Date-Grouped Meeting Rows (matching notebook_3.png) */}
          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-20 rounded-xl border border-[#EAECF0] dark:border-slate-800 bg-white dark:bg-slate-900 animate-pulse"
                />
              ))}
            </div>
          ) : groupedByDate.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 dark:border-[#2A2A32] bg-white dark:bg-[#141418] p-10 text-center space-y-4">
              <div className="max-w-xs mx-auto space-y-2 opacity-75">
                {["K", "A", "R"].map((initial, idx) => (
                  <div
                    key={initial}
                    className={`rounded-xl border border-[#EAECF0] dark:border-[#2A2A32] px-3 py-2 flex items-center gap-2.5 ${
                      idx === 1 ? "scale-105 bg-slate-50 dark:bg-[#1A1A20]" : ""
                    }`}
                  >
                    <span className="w-6 h-6 rounded-md bg-slate-200 dark:bg-[#24242C] text-[10px] font-bold flex items-center justify-center">
                      {initial}
                    </span>
                    <div className="flex-1 space-y-1">
                      <div className="h-2 w-3/4 rounded bg-slate-200 dark:bg-[#24242C]" />
                      <div className="h-1.5 w-1/2 rounded bg-slate-100 dark:bg-[#1F1F26]" />
                    </div>
                  </div>
                ))}
              </div>
              <div>
                <h3 className="text-sm font-semibold text-[#111827] dark:text-white">
                  Looks like you haven&apos;t recorded a meeting yet
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Once you capture or upload a meeting, it&apos;ll show up right here.
                </p>
              </div>
              <button
                onClick={() => setCreateOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#6E4AFF] hover:bg-[#5B45F8] text-white text-xs font-semibold"
              >
                <Plus className="w-3.5 h-3.5" />
                Capture
              </button>
            </div>
          ) : (
            <div className="space-y-5">
              {groupedByDate.map((group, groupIdx) => {
                const groupIds = group.items.map((m) => m.id);
                const allGroupSelected = groupIds.every((id) => selectedIds.includes(id));
                return (
                <div key={group.dateLabel} className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400 px-1">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={allGroupSelected}
                        onChange={() => toggleSelectGroup(groupIds)}
                        aria-label={`Select all meetings in ${group.dateLabel}`}
                        className="w-3.5 h-3.5 rounded accent-[#6E4AFF]"
                      />
                      <span>{group.dateLabel}</span>
                    </label>
                    {groupIdx === 0 && (
                      <button
                        type="button"
                        onClick={() => setFeedbackOpen(true)}
                        className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-[#6E4AFF] transition"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        Feedback
                      </button>
                    )}
                  </div>

                  <div className="space-y-2">
                    {group.items.map((meeting) => {
                      const hostColor = meeting.participants[0]?.avatar_color || "#5B45F8";
                      const isChecked = selectedIds.includes(meeting.id);
                      return (
                        <div
                          key={meeting.id}
                          className={`group rounded-xl border bg-white dark:bg-slate-900 px-4 py-3.5 hover:border-[#C7D2FE] dark:hover:border-indigo-700 hover:shadow-xs transition flex items-center justify-between gap-4 ${
                            isChecked
                              ? "border-[#6E4AFF] ring-1 ring-[#6E4AFF]/30"
                              : "border-[#EAECF0] dark:border-slate-800"
                          }`}
                        >
                          <div className="flex items-start gap-3 min-w-0 flex-1">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => toggleSelectMeeting(meeting.id)}
                              aria-label={`Select ${meeting.title}`}
                              className="w-3.5 h-3.5 mt-3 rounded accent-[#6E4AFF] shrink-0"
                            />
                            {/* Square Monogram Badge */}
                            <div
                              style={{ backgroundColor: hostColor }}
                              className="w-9 h-9 rounded-lg text-white font-bold text-xs flex items-center justify-center shrink-0 mt-0.5"
                            >
                              {getInitials(meeting.host_name)}
                            </div>

                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2">
                                <Link
                                  href={`/meetings/${meeting.id}`}
                                  className="text-sm font-semibold text-[#111827] dark:text-white group-hover:text-[#5B45F8] dark:group-hover:text-indigo-400 truncate transition"
                                >
                                  {meeting.title}
                                </Link>
                                <span
                                  title={meeting.platform}
                                  className="p-1 rounded border border-[#EAECF0] dark:border-slate-700 text-slate-400 shrink-0"
                                >
                                  <Bot className="w-3 h-3" />
                                </span>
                              </div>

                              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                <span>{formatTimeOnly(meeting.date)}</span>
                                <span>•</span>
                                <span>{formatDuration(meeting.duration_seconds)}</span>
                                <span>•</span>
                                <span>{meeting.host_name}</span>
                                <span>•</span>
                                <span className="inline-flex items-center gap-1">
                                  <Users className="w-3 h-3" />
                                  {meeting.participants.length}
                                </span>
                              </div>

                              {/* Channels / Tags */}
                              <div className="flex flex-wrap items-center gap-1.5 mt-2">
                                {meeting.tags.slice(0, 4).map((tag) => (
                                  <button
                                    key={tag.id}
                                    onClick={() => router.push(`/?tag=${encodeURIComponent(tag.name)}`)}
                                    className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-[#F3F4F6] dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-[#F1EFFD] hover:text-[#5B45F8] transition"
                                  >
                                    #{tag.name}
                                  </button>
                                ))}
                              </div>
                            </div>
                          </div>

                          {/* Right Actions */}
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="hidden sm:inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300">
                              <CheckSquare className="w-3 h-3" />
                              {meeting.completed_action_items_count}/{meeting.action_items_count}
                            </span>

                            <button
                              onClick={() => setDeleteTarget(meeting)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition"
                              title="Delete meeting"
                              aria-label={`Delete ${meeting.title}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>

                            <Link
                              href={`/meetings/${meeting.id}`}
                              aria-label={`Open ${meeting.title}`}
                              className="p-1 text-slate-400 group-hover:text-[#6E4AFF] transition"
                            >
                              <ChevronRight className="w-4 h-4" />
                            </Link>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
                );
              })}

              <p className="text-center text-xs text-slate-400 dark:text-zinc-500 pt-2 pb-4">
                You&apos;ve reached the end of your meetings.
              </p>
            </div>
          )}
        </div>
      </div>

      <CreateMeetingModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={(m) => router.push(`/meetings/${m.id}`)}
      />

      <DeleteMeetingModal
        open={Boolean(deleteTarget)}
        meetingTitle={deleteTarget?.title || ""}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
      />

      <FeedbackModal open={feedbackOpen} onClose={() => setFeedbackOpen(false)} />

      {/* Mobile Channel Bottom Sheet */}
      {channelSheetOpen && (
        <div
          className="fixed inset-0 z-50 md:hidden flex items-end bg-black/50"
          onClick={() => setChannelSheetOpen(false)}
        >
          <div
            className="w-full bg-[var(--bg-surface)] border-t border-[var(--border)] rounded-t-3xl p-5 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-[var(--text-primary)]">Select Channel</h3>
              <button
                type="button"
                onClick={() => setChannelSheetOpen(false)}
                className="p-1 text-[var(--text-muted)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-1.5">
              <button
                type="button"
                onClick={() => {
                  setChannelSheetOpen(false);
                  router.push("/");
                }}
                className={`w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-medium ${
                  !urlTag
                    ? "bg-[#F1EFFD] dark:bg-[#23203A] text-[#6E4AFF]"
                    : "hover:bg-[var(--bg-muted)]"
                }`}
              >
                All Channels
              </button>
              {CHANNELS.map((ch) => (
                <button
                  key={ch}
                  type="button"
                  onClick={() => {
                    setChannelSheetOpen(false);
                    router.push(`/?tag=${encodeURIComponent(ch)}`);
                  }}
                  className={`w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-medium flex items-center gap-2 ${
                    urlTag.toLowerCase() === ch.toLowerCase()
                      ? "bg-[#F1EFFD] dark:bg-[#23203A] text-[#6E4AFF]"
                      : "hover:bg-[var(--bg-muted)]"
                  }`}
                >
                  <Hash className="w-4 h-4 text-slate-400" />
                  {ch}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}

export default function MeetingsLibraryPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-slate-500">Loading meetings...</div>}>
      <MeetingsLibraryContent />
    </Suspense>
  );
}
