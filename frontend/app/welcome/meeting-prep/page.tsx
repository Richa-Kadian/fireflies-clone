"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUp,
  Calendar,
  ListChecks,
  Plus,
  Users,
} from "lucide-react";
import AppShell from "@/components/AppShell";
import CreateMeetingModal from "@/components/CreateMeetingModal";
import HomeSidebar from "@/components/HomeSidebar";
import { useToast } from "@/components/ToastContext";
import { api } from "@/lib/api";
import type {
  ChatConversationSummary,
  MeetingListItem,
  ScheduledMeeting,
} from "@/lib/types";

export default function MeetingPrepPage() {
  const { toast } = useToast();

  const [scheduled, setScheduled] = useState<ScheduledMeeting[]>([]);
  const [pastMeetings, setPastMeetings] = useState<MeetingListItem[]>([]);
  const [chats, setChats] = useState<ChatConversationSummary[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [inputText, setInputText] = useState("");
  const [reply, setReply] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [captureOpen, setCaptureOpen] = useState(false);

  const loadData = useCallback(() => {
    setLoading(true);
    Promise.all([
      api.listScheduledMeetings().catch(() => [] as ScheduledMeeting[]),
      api.listMeetings({ sort: "newest" }).catch(() => [] as MeetingListItem[]),
      api.listChats().catch(() => [] as ChatConversationSummary[]),
    ])
      .then(([schedList, mList, cList]) => {
        setScheduled(schedList);
        setPastMeetings(mList);
        setChats(cList);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    queueMicrotask(() => {
      loadData();
    });
  }, [loadData]);

  const upcoming = useMemo(
    () => scheduled.filter((s) => s.status !== "completed"),
    [scheduled]
  );

  const selectedMeeting = useMemo(() => {
    if (upcoming.length === 0) return null;
    return upcoming.find((u) => u.id === selectedId) || upcoming[0];
  }, [upcoming, selectedId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = inputText.trim();
    if (!q || sending) return;
    setSending(true);
    setInputText("");

    try {
      if (!selectedMeeting) {
        setReply(
          "There are no upcoming scheduled meetings right now. Schedule a meeting from Calendar or click + Capture to add one, then ask about it or add talking points here."
        );
        return;
      }

      // If user writes a talking point or there's no question mark, offer/save talking point
      const isQuestion = q.endsWith("?") || /^(what|who|when|how|why|summarize|list)\b/i.test(q);
      if (!isQuestion) {
        const existingPoints = selectedMeeting.talking_points
          ? selectedMeeting.talking_points.split("\n").filter(Boolean)
          : [];
        const updatedPoints = [...existingPoints, q].join("\n");
        const updated = await api.updateScheduledMeeting(selectedMeeting.id, {
          talking_points: updatedPoints,
        });
        setScheduled((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
        toast("Talking point saved to meeting prep.", "success");
        setReply(`Added talking point to "${selectedMeeting.title}":\n• ${q}`);
        return;
      }

      // Answer question using selected meeting metadata + relevant past meetings
      const usablePast = pastMeetings.find((m) => m.segments_count > 0) || pastMeetings[0];
      if (usablePast) {
        const res = await api.askFred(usablePast.id, q);
        setReply(
          `Prep context for "${selectedMeeting.title}" (drawing from "${usablePast.title}"):\n\n${res.answer}`
        );
      } else {
        setReply(
          `Meeting: ${selectedMeeting.title}\nScheduled: ${new Date(
            selectedMeeting.scheduled_at
          ).toLocaleString()}\nParticipants: ${selectedMeeting.participants_text || "None listed"}`
        );
      }
    } catch {
      toast("Failed to process Meeting Prep input.", "error");
    } finally {
      setSending(false);
    }
  };

  return (
    <AppShell pageTitle="Meeting Prep" compactRail homeHeader hideMobileHeader>
      <div className="flex-1 flex min-h-0 bg-white dark:bg-[#111114] relative">
        <HomeSidebar chats={chats} activeSection="meeting_prep" />

        {/* Two-Panel Meeting Prep Layout */}
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-[1fr_290px] min-w-0 min-h-0">
          {/* Left / Main Content Panel */}
          <div className="flex flex-col min-w-0 min-h-0">
            <div className="flex-1 overflow-y-auto px-4 sm:px-8 pt-6 pb-4 flex flex-col">
              {/* Top Upcoming Badge */}
              <div className="flex justify-center pt-2">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-[#E5E7EB] dark:border-[#27272C] bg-white dark:bg-[#1B1B20] text-xs font-medium text-[#111827] dark:text-zinc-100">
                  <Calendar className="w-3.5 h-3.5 text-amber-400" />
                  <span>{selectedMeeting ? selectedMeeting.title : "Upcoming"}</span>
                </div>
              </div>

              {loading ? (
                <div className="flex-1 flex items-center justify-center">
                  <div className="w-64 h-24 rounded-xl bg-slate-100 dark:bg-[#1A1A1F] animate-pulse" />
                </div>
              ) : !selectedMeeting ? (
                /* Empty State positioned lower-center matching app.fireflies.ai/welcome/meeting-prep */
                <div className="flex-1 flex flex-col items-center justify-center pt-16 pb-6 text-center space-y-4">
                  <div className="w-10 h-10 rounded-lg bg-[#F3F4F6] dark:bg-[#191926] border border-[#E5E7EB] dark:border-[#26263A] flex items-center justify-center">
                    <ListChecks className="w-5 h-5 text-[#6E4AFF]" />
                  </div>
                  <div className="space-y-1.5 max-w-sm">
                    <h1 className="text-base font-semibold text-[#111827] dark:text-white">
                      No upcoming meetings to prepare for
                    </h1>
                    <p className="text-xs text-slate-500 dark:text-zinc-400 leading-relaxed">
                      Review key takeaways from past meetings and get insights on participants.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCaptureOpen(true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#6E4AFF] hover:bg-[#5B45F8] text-white text-xs font-semibold shadow-sm transition"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Capture</span>
                  </button>
                </div>
              ) : (
                <div className="max-w-2xl w-full mx-auto py-8 space-y-5">
                  <div className="rounded-xl border border-[#EAECF0] dark:border-[#27272C] bg-[#F9FAFB] dark:bg-[#16161A] p-5 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h1 className="text-base font-semibold text-[#111827] dark:text-white">
                          {selectedMeeting.title}
                        </h1>
                        <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
                          {new Date(selectedMeeting.scheduled_at).toLocaleString()} ·{" "}
                          {selectedMeeting.duration_minutes} mins
                        </p>
                      </div>
                      <Link
                        href="/calendar"
                        className="text-xs font-medium text-[#6E4AFF] hover:underline shrink-0"
                      >
                        Manage in Calendar
                      </Link>
                    </div>

                    {selectedMeeting.participants_text && (
                      <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-zinc-300">
                        <Users className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>{selectedMeeting.participants_text}</span>
                      </div>
                    )}

                    <div className="pt-2 border-t border-[#EAECF0] dark:border-[#27272C] space-y-1.5">
                      <p className="text-xs font-semibold text-[#111827] dark:text-white">
                        Talking Points
                      </p>
                      {selectedMeeting.talking_points ? (
                        <ul className="space-y-1 text-xs text-slate-600 dark:text-zinc-300 list-disc pl-4">
                          {selectedMeeting.talking_points
                            .split("\n")
                            .filter(Boolean)
                            .map((pt, idx) => (
                              <li key={idx}>{pt}</li>
                            ))}
                        </ul>
                      ) : (
                        <p className="text-xs text-slate-400">
                          No talking points added yet. Type a talking point below to save it.
                        </p>
                      )}
                    </div>
                  </div>

                  {pastMeetings.length > 0 && (
                    <div className="rounded-xl border border-[#EAECF0] dark:border-[#27272C] bg-white dark:bg-[#16161A] p-4 space-y-2">
                      <p className="text-xs font-semibold text-[#111827] dark:text-white">
                        Recent Past Context
                      </p>
                      <div className="space-y-1.5">
                        {pastMeetings.slice(0, 2).map((m) => (
                          <Link
                            key={m.id}
                            href={`/meetings/${m.id}?from=meeting-prep`}
                            className="block text-xs text-slate-600 dark:text-zinc-300 hover:text-[#6E4AFF] transition"
                          >
                            • {m.title} ({m.action_items_count} action items)
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {reply && (
                <div className="max-w-2xl w-full mx-auto mb-3 rounded-xl border border-[#6E4AFF]/40 bg-[#F1EFFD]/50 dark:bg-[#1F1B2E] p-3.5 text-xs text-[#111827] dark:text-zinc-100 whitespace-pre-line">
                  {reply}
                </div>
              )}
            </div>

            {/* Bottom Conversational Input */}
            <div className="px-4 sm:px-8 pb-4 pt-2 shrink-0">
              <div className="max-w-2xl mx-auto">
                <form
                  onSubmit={handleSubmit}
                  className="rounded-xl border border-[#E5E7EB] dark:border-[#2A2A30] bg-white dark:bg-[#16161A] px-3.5 py-2.5 flex items-center gap-2 focus-within:border-[#6E4AFF]/70 transition"
                >
                  <input
                    type="text"
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    placeholder="Ask about this meeting or add a talking point"
                    className="flex-1 bg-transparent text-sm text-[#111827] dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!inputText.trim() || sending}
                    aria-label="Send meeting prep message"
                    className="w-8 h-8 rounded-lg bg-[#6E4AFF] hover:bg-[#5B45F8] disabled:opacity-40 text-white flex items-center justify-center transition shrink-0"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                </form>
              </div>
            </div>
          </div>

          {/* Right-Side Upcoming Meetings Panel */}
          <aside className="border-t lg:border-t-0 lg:border-l border-[#EAECF0] dark:border-[#222227] bg-[#FAFAFB] dark:bg-[#0D0D10] p-5 flex flex-col">
            {upcoming.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center space-y-2.5 py-8">
                <div className="w-9 h-9 rounded-lg bg-[#F3F4F6] dark:bg-[#191926] border border-[#E5E7EB] dark:border-[#26263A] flex items-center justify-center">
                  <Calendar className="w-4 h-4 text-[#6E4AFF]" />
                </div>
                <p className="text-xs font-semibold text-[#111827] dark:text-white">
                  No upcoming meetings
                </p>
                <p className="text-[11px] text-slate-500 dark:text-zinc-400 leading-relaxed max-w-[220px]">
                  Meetings from your calendar show up here. Turn Fred on for any of them to take
                  notes.
                </p>
                <Link
                  href="/calendar"
                  className="text-[11px] font-medium text-[#6E4AFF] hover:underline pt-1"
                >
                  Schedule in Calendar →
                </Link>
              </div>
            ) : (
              <div className="space-y-3 flex-1 overflow-y-auto">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-[#111827] dark:text-white">
                    Upcoming ({upcoming.length})
                  </p>
                  <Link href="/calendar" className="text-[11px] text-[#6E4AFF] hover:underline">
                    + Schedule
                  </Link>
                </div>
                <div className="space-y-2">
                  {upcoming.map((item) => {
                    const active = selectedMeeting?.id === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setSelectedId(item.id);
                          setReply(null);
                        }}
                        className={`w-full text-left p-3 rounded-xl border transition space-y-1 ${
                          active
                            ? "border-[#6E4AFF] bg-[#F1EFFD]/70 dark:bg-[#232328]"
                            : "border-[#EAECF0] dark:border-[#222227] bg-white dark:bg-[#16161A] hover:border-[#6E4AFF]/50"
                        }`}
                      >
                        <p className="text-xs font-semibold text-[#111827] dark:text-white truncate">
                          {item.title}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                          {new Date(item.scheduled_at).toLocaleString(undefined, {
                            month: "short",
                            day: "numeric",
                            hour: "numeric",
                            minute: "2-digit",
                          })}{" "}
                          · {item.duration_minutes}m
                        </p>
                        {item.participants_text && (
                          <p className="text-[11px] text-slate-400 truncate">
                            {item.participants_text}
                          </p>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </aside>
        </div>

        {/* Floating Get Started & Help buttons */}
        <div className="hidden sm:flex items-center gap-2.5 fixed bottom-4 right-5 z-20">
          <Link
            href="/ai-skills"
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-[#E5E7EB] dark:border-[#2A2A32] bg-white dark:bg-[#18181D] text-xs font-medium text-[#111827] dark:text-zinc-200 shadow-lg hover:border-[#6E4AFF] transition"
          >
            <span className="w-3.5 h-3.5 rounded-full border-2 border-[#6E4AFF]/40 border-t-[#6E4AFF]" />
            <span>Get started · {Math.min(7, pastMeetings.length)}/7</span>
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

      <CreateMeetingModal
        open={captureOpen}
        onClose={() => {
          setCaptureOpen(false);
          loadData();
        }}
        onCreated={() => loadData()}
      />
    </AppShell>
  );
}
