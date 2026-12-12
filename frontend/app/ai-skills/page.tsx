"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Bot,
  ChevronDown,
  Clock,
  Code2,
  FileText,
  Loader2,
  Search,
  Send,
  Sparkles,
  Zap,
} from "lucide-react";
import AppShell from "@/components/AppShell";
import { useToast } from "@/components/ToastContext";
import { api } from "@/lib/api";
import type { AskFredResponse, MeetingListItem } from "@/lib/types";

interface SkillDef {
  id: string;
  name: string;
  category: string;
  vendor: string;
  usageLabel: string;
  badgeBg: string;
  description: string;
  prompt: string;
  defaultActive: boolean;
}

const DISCOVER_SKILLS: SkillDef[] = [
  {
    id: "automation_finder",
    name: "Automation Finder",
    category: "Engineering",
    vendor: "Fireflies",
    usageLabel: "72.6k",
    badgeBg: "#6E7BF2",
    description: "Identify repetitive manual workflows and automation opportunities discussed.",
    prompt: "What manual processes or automation opportunities were discussed in this meeting?",
    defaultActive: true,
  },
  {
    id: "process_improvement",
    name: "Process Improvement",
    category: "Engineering",
    vendor: "Fireflies",
    usageLabel: "59.6k",
    badgeBg: "#10B981",
    description: "Surface workflow bottlenecks, blockers, and concrete process improvements.",
    prompt: "What process improvements, bottlenecks, or action items were discussed?",
    defaultActive: false,
  },
  {
    id: "feature_requirements",
    name: "Feature Requirements",
    category: "Engineering",
    vendor: "Fireflies",
    usageLabel: "58.1k",
    badgeBg: "#6E7BF2",
    description: "Extract product specs, technical requirements, and scope decisions.",
    prompt: "What feature requirements, technical specs, or decisions were discussed?",
    defaultActive: true,
  },
];

const ACTIVE_STORAGE_KEY = "fireflies_active_skills_v1";

interface SkillRunEntry {
  id: string;
  skillName: string;
  meetingId: number;
  meetingTitle: string;
  response: AskFredResponse;
}

export default function AiSkillsPage() {
  const router = useRouter();
  const { toast } = useToast();

  const [tab, setTab] = useState<"discover" | "active" | "feed">("discover");
  const [category, setCategory] = useState("Engineering");
  const [searchOpen, setSearchOpen] = useState(false);
  const [skillQuery, setSkillQuery] = useState("");
  const [activeIds, setActiveIds] = useState<Record<string, boolean>>({
    automation_finder: true,
    process_improvement: false,
    feature_requirements: true,
  });

  const [meetings, setMeetings] = useState<MeetingListItem[]>([]);
  const [selectedMeetingId, setSelectedMeetingId] = useState<number | null>(null);
  const [customQuestion, setCustomQuestion] = useState("");
  const [runningSkillId, setRunningSkillId] = useState<string | null>(null);
  const [feed, setFeed] = useState<SkillRunEntry[]>([]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(ACTIVE_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          queueMicrotask(() => setActiveIds(parsed));
        }
      }
    } catch {
      // ignore
    }
    api
      .listMeetings({ sort: "newest" })
      .then((list) => {
        setMeetings(list);
        if (list.length > 0) setSelectedMeetingId(list[0].id);
      })
      .catch(() => {});
  }, []);

  const toggleSkillActive = (id: string) => {
    setActiveIds((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      try {
        window.localStorage.setItem(ACTIVE_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const runSkill = async (skill: SkillDef) => {
    if (!selectedMeetingId) {
      toast("No meetings available to analyze.", "info");
      return;
    }
    setRunningSkillId(skill.id);
    try {
      const res = await api.askFred(selectedMeetingId, skill.prompt);
      const meeting = meetings.find((m) => m.id === selectedMeetingId);
      setFeed((prev) => [
        {
          id: `${skill.id}-${Date.now()}`,
          skillName: skill.name,
          meetingId: selectedMeetingId,
          meetingTitle: meeting?.title || `Meeting #${selectedMeetingId}`,
          response: res,
        },
        ...prev,
      ]);
      setTab("feed");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to run skill", "error");
    } finally {
      setRunningSkillId(null);
    }
  };

  const handleAskCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = customQuestion.trim();
    if (!q || !selectedMeetingId) return;
    setRunningSkillId("custom");
    try {
      const res = await api.askFred(selectedMeetingId, q);
      const meeting = meetings.find((m) => m.id === selectedMeetingId);
      setFeed((prev) => [
        {
          id: `custom-${Date.now()}`,
          skillName: `AskFred: "${q}"`,
          meetingId: selectedMeetingId,
          meetingTitle: meeting?.title || `Meeting #${selectedMeetingId}`,
          response: res,
        },
        ...prev,
      ]);
      setCustomQuestion("");
      setTab("feed");
    } catch (err) {
      toast(err instanceof Error ? err.message : "AskFred failed", "error");
    } finally {
      setRunningSkillId(null);
    }
  };

  const filteredSkills = DISCOVER_SKILLS.filter((s) => {
    const matchTab = tab === "active" ? Boolean(activeIds[s.id]) : true;
    const matchCat = category === "All" || s.category === category;
    const matchQ =
      !skillQuery.trim() ||
      s.name.toLowerCase().includes(skillQuery.toLowerCase()) ||
      s.description.toLowerCase().includes(skillQuery.toLowerCase());
    return matchTab && matchCat && matchQ;
  });

  return (
    <AppShell pageTitle="AI Skills">
      <div className="flex-1 overflow-y-auto bg-[var(--bg-canvas)]">
        <div className="max-w-2xl mx-auto px-4 py-5 md:py-8 space-y-5">
          {/* Top Tabs + Create Button (matching app.fireflies.ai/skills) */}
          <div className="flex items-center justify-between gap-3 border-b border-[var(--border)] pb-3">
            <div className="flex items-center gap-4 text-sm font-medium">
              <button
                type="button"
                onClick={() => setTab("discover")}
                className={`pb-1 border-b-2 transition ${
                  tab === "discover"
                    ? "border-[#6E4AFF] text-[var(--text-primary)] font-semibold"
                    : "border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                }`}
              >
                Discover
              </button>
              <button
                type="button"
                onClick={() => setTab("active")}
                className={`pb-1 border-b-2 transition ${
                  tab === "active"
                    ? "border-[#6E4AFF] text-[var(--text-primary)] font-semibold"
                    : "border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                }`}
              >
                Active
              </button>
              <button
                type="button"
                onClick={() => setTab("feed")}
                className={`pb-1 border-b-2 transition ${
                  tab === "feed"
                    ? "border-[#6E4AFF] text-[var(--text-primary)] font-semibold"
                    : "border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                }`}
              >
                Feed ({feed.length})
              </button>
            </div>

            <button
              type="button"
              onClick={() =>
                toast("Custom AI Skill builder is Coming Soon — ask Fred below instead!", "info")
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#6E4AFF] hover:bg-[#5B45F8] text-white text-xs font-semibold transition"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Create</span>
            </button>
          </div>

          {/* Category Dropdown + Search Icon (matching screenshot) */}
          {tab !== "feed" && (
            <div className="space-y-2.5">
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Code2 className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    aria-label="Filter AI Skills by category"
                    className="w-full appearance-none pl-9 pr-8 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] text-xs font-medium text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[#6E4AFF]"
                  >
                    <option value="Engineering">Engineering</option>
                    <option value="All">All Categories</option>
                  </select>
                  <ChevronDown className="w-4 h-4 text-[var(--text-muted)] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>

                <button
                  type="button"
                  onClick={() => setSearchOpen((o) => !o)}
                  aria-label="Search skills"
                  className={`p-2.5 rounded-xl border transition ${
                    searchOpen
                      ? "border-[#6E4AFF] bg-[#F1EFFD] dark:bg-[#23203A] text-[#6E4AFF]"
                      : "border-[var(--border)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <Search className="w-4 h-4" />
                </button>
              </div>

              {searchOpen && (
                <input
                  type="text"
                  value={skillQuery}
                  onChange={(e) => setSkillQuery(e.target.value)}
                  placeholder="Filter skills..."
                  className="w-full px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] text-xs focus:outline-none focus:ring-2 focus:ring-[#6E4AFF]"
                />
              )}
            </div>
          )}

          {/* Meeting Context Selector + AskFred Prompt */}
          <div className="flex flex-col sm:flex-row gap-2">
            {meetings.length > 0 && (
              <select
                value={selectedMeetingId ?? ""}
                onChange={(e) => setSelectedMeetingId(Number(e.target.value))}
                aria-label="Select meeting for AI Skills"
                className="px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] text-xs font-medium sm:max-w-[220px] truncate"
              >
                {meetings.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.title}
                  </option>
                ))}
              </select>
            )}

            <form
              onSubmit={handleAskCustom}
              className="flex-1 flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] p-1.5 pl-3 focus-within:ring-2 focus-within:ring-[#6E4AFF]"
            >
              <Bot className="w-4 h-4 text-[#6E4AFF] shrink-0" />
              <input
                type="text"
                value={customQuestion}
                onChange={(e) => setCustomQuestion(e.target.value)}
                placeholder="Ask Fred about the selected meeting..."
                className="flex-1 bg-transparent text-xs py-1 focus:outline-none"
              />
              <button
                type="submit"
                disabled={!customQuestion.trim() || !selectedMeetingId || runningSkillId === "custom"}
                className="px-3 py-1.5 rounded-lg bg-[#6E4AFF] hover:bg-[#5B45F8] disabled:opacity-40 text-white text-xs font-semibold flex items-center gap-1 transition"
              >
                {runningSkillId === "custom" ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
                Ask
              </button>
            </form>
          </div>

          {/* Skills Cards or Feed */}
          {tab === "feed" ? (
            <div className="space-y-3">
              {feed.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[var(--border)] p-8 text-center space-y-2">
                  <FileText className="w-6 h-6 text-[var(--text-muted)] mx-auto" />
                  <p className="text-xs text-[var(--text-muted)]">
                    Click any skill card under Discover or ask Fred a question above to see grounded
                    results here.
                  </p>
                </div>
              ) : (
                feed.map((entry) => (
                  <div
                    key={entry.id}
                    className="rounded-2xl border border-[var(--border)] bg-[var(--bg-surface)] p-4 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#6E4AFF]">
                        {entry.skillName}
                      </span>
                      <Link
                        href={`/meetings/${entry.meetingId}?from=ai-skills`}
                        className="text-[11px] text-[var(--text-muted)] hover:text-[#6E4AFF] flex items-center gap-1"
                      >
                        {entry.meetingTitle}
                        <ArrowRight className="w-3 h-3" />
                      </Link>
                    </div>
                    <p className="text-xs text-[var(--text-primary)] whitespace-pre-line leading-relaxed">
                      {entry.response.answer}
                    </p>
                    {entry.response.citations.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {entry.response.citations.map((c, idx) => (
                          <button
                            key={`${c.segment_id}-${idx}`}
                            type="button"
                            onClick={() =>
                              router.push(
                                `/meetings/${entry.meetingId}?t=${Math.floor(c.start_time)}&from=ai-skills`
                              )
                            }
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#F1EFFD] dark:bg-[#23203A] text-[#5B45F8] dark:text-[#9F8CFF] text-[11px] font-medium hover:opacity-90 transition"
                          >
                            <Clock className="w-3 h-3" />
                            {c.timestamp} · {c.speaker}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {filteredSkills.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[var(--border)] p-8 text-center text-xs text-[var(--text-muted)]">
                  No skills enabled or matching your filter.
                </div>
              ) : (
                filteredSkills.map((skill, idx) => {
                  const isActive = Boolean(activeIds[skill.id]);
                  const isRunning = runningSkillId === skill.id;
                  return (
                    <div
                      key={skill.id}
                      className={`rounded-2xl border p-4 bg-[var(--bg-surface)] flex items-center justify-between gap-3 transition ${
                        idx === 0 && tab === "discover"
                          ? "border-[#6E4AFF]/70"
                          : "border-[var(--border)] hover:border-[#6E4AFF]/50"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => runSkill(skill)}
                        disabled={isRunning}
                        className="flex items-center gap-3.5 min-w-0 flex-1 text-left"
                      >
                        <div
                          className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                          style={{ backgroundColor: skill.badgeBg }}
                        >
                          {isRunning ? (
                            <Loader2 className="w-5 h-5 text-white animate-spin" />
                          ) : (
                            <Sparkles className="w-5 h-5 text-white" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[var(--text-primary)] truncate">
                            {skill.name}
                          </p>
                          <div className="flex items-center gap-2 text-xs text-[var(--text-muted)] mt-0.5">
                            <span className="inline-flex items-center gap-1">
                              <span className="w-2.5 h-2.5 rounded-xs bg-[#EC4899] inline-block" />
                              {skill.vendor}
                            </span>
                            <span className="inline-flex items-center gap-0.5">
                              <Zap className="w-3 h-3" />
                              {skill.usageLabel}
                            </span>
                          </div>
                        </div>
                      </button>

                      <button
                        type="button"
                        role="switch"
                        aria-checked={isActive}
                        aria-label={`Toggle ${skill.name}`}
                        onClick={() => toggleSkillActive(skill.id)}
                        className={`w-10 h-6 rounded-full p-0.5 flex items-center transition shrink-0 ${
                          isActive
                            ? "bg-[#6E4AFF] justify-end"
                            : "bg-slate-300 dark:bg-zinc-700 justify-start"
                        }`}
                      >
                        <span className="w-5 h-5 rounded-full bg-white shadow" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
