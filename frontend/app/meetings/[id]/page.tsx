"use client";

import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowUp,
  BarChart3,
  Bookmark,
  Check,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  Copy,
  Info,
  MessageSquarePlus,
  MoreHorizontal,
  Pencil,
  Plus,
  Scissors,
  Search,
  Send,
  Share2,
  Sparkles,
  Square,
  Star,
  Trash2,
  Video,
  X,
} from "lucide-react";
import AppShell from "@/components/AppShell";
import DeleteMeetingModal from "@/components/DeleteMeetingModal";
import EditMeetingModal from "@/components/EditMeetingModal";
import MediaPlayer from "@/components/MediaPlayer";
import { useToast } from "@/components/ToastContext";
import { api } from "@/lib/api";
import { formatDuration, formatMeetingDate, formatTimestamp, getInitials } from "@/lib/format";
import type { ActionItem, AskFredCitation, MeetingDetail, TranscriptSegment } from "@/lib/types";

function HighlightedText({ text, query }: { text: string; query: string }) {
  if (!query.trim()) return <>{text}</>;
  const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const regex = new RegExp(`(${escaped})`, "gi");
  const parts = text.split(regex);
  return (
    <>
      {parts.map((part, i) =>
        regex.test(part) ? (
          <mark
            key={i}
            className="bg-amber-200 dark:bg-amber-600/60 text-slate-900 dark:text-white rounded px-0.5"
          >
            {part}
          </mark>
        ) : (
          <React.Fragment key={i}>{part}</React.Fragment>
        )
      )}
    </>
  );
}

function StructuredSummary({
  text,
  onSeek,
}: {
  text: string;
  onSeek: (sec: number) => void;
}) {
  const parseTs = (mmss: string) => {
    const [m, s] = mmss.split(":").map(Number);
    return (m || 0) * 60 + (s || 0);
  };

  const renderWithTimestamps = (line: string) => {
    const parts = line.split(/(\(\d{2}:\d{2}\))/g);
    return parts.map((p, idx) => {
      const m = /^\((\d{2}:\d{2})\)$/.exec(p);
      if (m) {
        return (
          <button
            key={idx}
            type="button"
            onClick={() => onSeek(parseTs(m[1]))}
            className="text-xs font-mono text-[#6E4AFF] dark:text-[#9F8CFF] hover:underline mx-0.5"
          >
            {p}
          </button>
        );
      }
      return <React.Fragment key={idx}>{p}</React.Fragment>;
    });
  };

  const blocks = text.split(/\n{2,}/);
  return (
    <div className="space-y-3.5 text-[13.5px] text-slate-700 dark:text-zinc-300 leading-relaxed">
      {blocks.map((block, bIdx) => {
        const lines = block.split("\n").filter((l) => l.trim());
        return (
          <div key={bIdx} className="space-y-1.5">
            {lines.map((line, lIdx) => {
              if (line.startsWith("### ")) {
                return (
                  <h4
                    key={lIdx}
                    className="text-sm font-semibold text-[#111827] dark:text-white pt-1"
                  >
                    {line.replace(/^###\s+/, "")}
                  </h4>
                );
              }
              if (line.startsWith("- ")) {
                return (
                  <div key={lIdx} className="flex items-start gap-2 pl-1">
                    <span className="text-slate-400 mt-0.5">•</span>
                    <span className="flex-1">{renderWithTimestamps(line.slice(2))}</span>
                  </div>
                );
              }
              return <p key={lIdx}>{renderWithTimestamps(line)}</p>;
            })}
          </div>
        );
      })}
    </div>
  );
}

interface ChatMsg {
  role: "user" | "assistant";
  text: string;
  citations?: AskFredCitation[];
}

function MeetingDetailContent() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();

  const meetingId = Number(params.id);
  const initialTimeParam = Number(searchParams.get("t") || 0);

  const [meeting, setMeeting] = useState<MeetingDetail | null>(null);
  const [loading, setLoading] = useState(true);

  // Media player state
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [muted, setMuted] = useState(false);

  // Panel tabs & Smart Search drawer
  const [smartSearchOpen, setSmartSearchOpen] = useState(false);
  const [aiFilter, setAiFilter] = useState<"" | "question" | "positive" | "highlighted">("");
  const [leftTab, setLeftTab] = useState<"summary" | "topics" | "actions">("summary");
  const [rightTab, setRightTab] = useState<"transcript" | "askfred" | "soundbites">("transcript");

  // Transcript search & filter
  const [transcriptQuery, setTranscriptQuery] = useState("");
  const [matchCursor, setMatchCursor] = useState(0);
  const [speakerFilter, setSpeakerFilter] = useState<string>("");

  // Modals & menus
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [meetingInfoOpen, setMeetingInfoOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);

  // Action item creation & inline edit
  const [newActionText, setNewActionText] = useState("");
  const [newActionAssignee, setNewActionAssignee] = useState("");
  const [newActionDue, setNewActionDue] = useState("");
  const [editingActionId, setEditingActionId] = useState<number | null>(null);
  const [editingActionText, setEditingActionText] = useState("");
  const [editingActionAssignee, setEditingActionAssignee] = useState("");
  const [editingActionDue, setEditingActionDue] = useState("");

  // Segment inline edit & comment/soundbite
  const [editingSegId, setEditingSegId] = useState<number | null>(null);
  const [editingSegSpeaker, setEditingSegSpeaker] = useState("");
  const [editingSegText, setEditingSegText] = useState("");
  const [commentTargetSegId, setCommentTargetSegId] = useState<number | null>(null);
  const [commentContent, setCommentContent] = useState("");
  const [commentIsSoundbite, setCommentIsSoundbite] = useState(false);
  const [soundbiteTitle, setSoundbiteTitle] = useState("");

  // AskFred chat
  const [fredMessages, setFredMessages] = useState<ChatMsg[]>([
    {
      role: "assistant",
      text: "Hi! I'm AskFred. Ask me anything about this meeting's transcript, decisions, or action items.",
    },
  ]);
  const [fredInput, setFredInput] = useState("");
  const [fredLoading, setFredLoading] = useState(false);

  const segmentRefs = useRef<Record<number, HTMLDivElement | null>>({});
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [audioFailed, setAudioFailed] = useState(false);
  const [mediaDuration, setMediaDuration] = useState<number | null>(null);
  const [regenerating, setRegenerating] = useState(false);
  const [summaryCollapsed, setSummaryCollapsed] = useState(false);
  const [attachText, setAttachText] = useState("");
  const [attaching, setAttaching] = useState(false);
  const hasRealAudio = Boolean(meeting?.media_path) && !audioFailed;
  const isVideoMedia = Boolean(meeting?.media_type?.startsWith("video/"));
  const mediaSrc = meeting?.media_path ? api.getMediaUrl(meeting.media_path) : "";
  const effectiveDuration = mediaDuration || meeting?.duration_seconds || 180;

  useEffect(() => {
    if (!meetingId || Number.isNaN(meetingId)) return;
    let cancelled = false;
    api
      .getMeeting(meetingId)
      .then((data) => {
        if (cancelled) return;
        setMeeting(data);
        if (initialTimeParam > 0) {
          setCurrentTime(initialTimeParam);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          toast(err instanceof Error ? err.message : "Failed to load meeting", "error");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [meetingId, initialTimeParam, toast]);

  // Sync real HTML5 <audio> / <video> when meeting has media_path, or run simulated timer otherwise
  useEffect(() => {
    if (!meeting) return;
    const mediaEl = isVideoMedia ? videoRef.current : audioRef.current;
    if (hasRealAudio && mediaEl) {
      mediaEl.playbackRate = playbackRate;
      mediaEl.muted = muted;
      if (isPlaying) {
        mediaEl.play().catch(() => {
          // Browser autoplay policy fallback
        });
      } else {
        mediaEl.pause();
      }
      return;
    }

    if (!isPlaying) return;
    const interval = setInterval(() => {
      setCurrentTime((prev) => {
        const next = prev + 0.25 * playbackRate;
        if (next >= effectiveDuration) {
          setIsPlaying(false);
          return effectiveDuration;
        }
        return next;
      });
    }, 250);
    return () => clearInterval(interval);
  }, [isPlaying, playbackRate, muted, hasRealAudio, isVideoMedia, effectiveDuration, meeting]);

  const activeSegmentId = useMemo(() => {
    if (!meeting || meeting.transcript_segments.length === 0) return null;
    const segs = meeting.transcript_segments;
    for (let i = segs.length - 1; i >= 0; i--) {
      if (currentTime >= segs[i].start_time) {
        return segs[i].id;
      }
    }
    return segs[0].id;
  }, [meeting, currentTime]);

  useEffect(() => {
    if (isPlaying && activeSegmentId && segmentRefs.current[activeSegmentId]) {
      segmentRefs.current[activeSegmentId]?.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
      });
    }
  }, [activeSegmentId, isPlaying]);

  const handleSeek = (time: number) => {
    const clamped = Math.min(Math.max(0, time), effectiveDuration);
    setCurrentTime(clamped);
    const mediaEl = isVideoMedia ? videoRef.current : audioRef.current;
    if (hasRealAudio && mediaEl) {
      mediaEl.currentTime = clamped;
    }
  };

  const seekTo = (time: number) => {
    handleSeek(time);
    setRightTab("transcript");
  };

  // Conversation Intelligence metrics (for Smart Search drawer)
  const intelStats = useMemo(() => {
    if (!meeting || meeting.transcript_segments.length === 0) {
      return {
        questions: 0,
        highlighted: 0,
        sentiments: { neutral: 100, positive: 0, negative: 0 },
        talktime: [] as { speaker: string; pct: number }[],
      };
    }
    const segs = meeting.transcript_segments;
    const questions = segs.filter(
      (s) => s.sentiment === "question" || s.text.includes("?")
    ).length;
    const highlighted = segs.filter((s) => s.is_highlighted).length;

    const pos = segs.filter((s) => s.sentiment === "positive").length;
    const posPct = Math.round((pos / segs.length) * 100);
    const neuPct = 100 - posPct;

    const speakerDur: Record<string, number> = {};
    let totalDur = 0;
    for (const s of segs) {
      const d = Math.max(5, (s.end_time || s.start_time + 15) - s.start_time);
      speakerDur[s.speaker_name] = (speakerDur[s.speaker_name] || 0) + d;
      totalDur += d;
    }
    const talktime = Object.entries(speakerDur)
      .map(([speaker, dur]) => ({ speaker, pct: Math.round((dur / totalDur) * 100) }))
      .sort((a, b) => b.pct - a.pct);

    return {
      questions,
      highlighted,
      sentiments: { neutral: neuPct, positive: posPct, negative: 0 },
      talktime,
    };
  }, [meeting]);

  const visibleSegments = useMemo(() => {
    if (!meeting) return [];
    let list = meeting.transcript_segments;
    if (speakerFilter) {
      list = list.filter((s) => s.speaker_name === speakerFilter);
    }
    if (aiFilter === "question") {
      list = list.filter((s) => s.sentiment === "question" || s.text.includes("?"));
    } else if (aiFilter === "positive") {
      list = list.filter((s) => s.sentiment === "positive");
    } else if (aiFilter === "highlighted") {
      list = list.filter((s) => s.is_highlighted);
    }
    return list;
  }, [meeting, speakerFilter, aiFilter]);

  const matchedSegmentIds = useMemo(() => {
    const q = transcriptQuery.trim().toLowerCase();
    if (!q) return [];
    return visibleSegments
      .filter(
        (s) => s.text.toLowerCase().includes(q) || s.speaker_name.toLowerCase().includes(q)
      )
      .map((s) => s.id);
  }, [visibleSegments, transcriptQuery]);

  const jumpToMatch = (idx: number) => {
    if (matchedSegmentIds.length === 0) return;
    const wrapped = (idx + matchedSegmentIds.length) % matchedSegmentIds.length;
    setMatchCursor(wrapped);
    const segId = matchedSegmentIds[wrapped];
    const seg = meeting?.transcript_segments.find((s) => s.id === segId);
    if (seg) {
      handleSeek(seg.start_time);
      segmentRefs.current[segId]?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  };

  // Action items handlers
  const handleAddActionItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!meeting || !newActionText.trim()) return;
    try {
      const created = await api.createActionItem(meeting.id, {
        text: newActionText.trim(),
        assignee: newActionAssignee.trim() || undefined,
        due_date: newActionDue.trim() || undefined,
      });
      setMeeting({ ...meeting, action_items: [...meeting.action_items, created] });
      setNewActionText("");
      setNewActionAssignee("");
      setNewActionDue("");
      toast("Action item added");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to add action item", "error");
    }
  };

  const handleToggleActionItem = async (item: ActionItem) => {
    if (!meeting) return;
    try {
      const updated = await api.updateActionItem(item.id, { is_completed: !item.is_completed });
      setMeeting({
        ...meeting,
        action_items: meeting.action_items.map((a) => (a.id === item.id ? updated : a)),
      });
    } catch {
      toast("Failed to update action item", "error");
    }
  };

  const handleSaveActionEdit = async (itemId: number) => {
    if (!meeting) return;
    const trimmedTitle = editingActionText.trim();
    if (!trimmedTitle) {
      toast("Action item title cannot be empty.", "error");
      return;
    }
    try {
      const updated = await api.updateActionItem(itemId, {
        text: trimmedTitle,
        assignee: editingActionAssignee.trim(),
        due_date: editingActionDue.trim(),
      });
      setMeeting({
        ...meeting,
        action_items: meeting.action_items.map((a) => (a.id === itemId ? updated : a)),
      });
      setEditingActionId(null);
      toast("Action item updated");
    } catch {
      toast("Failed to update action item", "error");
    }
  };

  const handleDeleteActionItem = async (itemId: number) => {
    if (!meeting) return;
    try {
      await api.deleteActionItem(itemId);
      setMeeting({
        ...meeting,
        action_items: meeting.action_items.filter((a) => a.id !== itemId),
      });
      toast("Action item removed");
    } catch {
      toast("Failed to delete action item", "error");
    }
  };

  // Segment handlers
  const handleToggleHighlight = async (seg: TranscriptSegment) => {
    if (!meeting) return;
    try {
      const updated = await api.updateSegment(seg.id, { is_highlighted: !seg.is_highlighted });
      setMeeting({
        ...meeting,
        transcript_segments: meeting.transcript_segments.map((s) =>
          s.id === seg.id ? updated : s
        ),
      });
    } catch {
      toast("Failed to highlight segment", "error");
    }
  };

  const handleSaveSegmentEdit = async (segId: number) => {
    if (!meeting || !editingSegText.trim()) return;
    try {
      const updated = await api.updateSegment(segId, {
        speaker_name: editingSegSpeaker.trim(),
        text: editingSegText.trim(),
      });
      setMeeting({
        ...meeting,
        transcript_segments: meeting.transcript_segments.map((s) =>
          s.id === segId ? updated : s
        ),
      });
      setEditingSegId(null);
      toast("Transcript segment updated");
    } catch {
      toast("Failed to update segment", "error");
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!meeting || !commentTargetSegId || !commentContent.trim()) return;
    try {
      const created = await api.addSegmentComment(commentTargetSegId, {
        content: commentContent.trim(),
        is_soundbite: commentIsSoundbite,
        soundbite_title: commentIsSoundbite ? soundbiteTitle.trim() || "Key Soundbite" : undefined,
      });
      setMeeting({
        ...meeting,
        transcript_segments: meeting.transcript_segments.map((s) =>
          s.id === commentTargetSegId ? { ...s, comments: [...s.comments, created] } : s
        ),
      });
      setCommentTargetSegId(null);
      setCommentContent("");
      setCommentIsSoundbite(false);
      setSoundbiteTitle("");
      toast(commentIsSoundbite ? "Soundbite clipped!" : "Comment added!");
    } catch {
      toast("Failed to save comment", "error");
    }
  };

  const handleDeleteComment = async (segId: number, commentId: number) => {
    if (!meeting) return;
    try {
      await api.deleteSegmentComment(commentId);
      setMeeting({
        ...meeting,
        transcript_segments: meeting.transcript_segments.map((s) =>
          s.id === segId ? { ...s, comments: s.comments.filter((c) => c.id !== commentId) } : s
        ),
      });
      toast("Removed");
    } catch {
      toast("Failed to delete comment", "error");
    }
  };

  // AskFred handler
  const sendFredQuestion = async (questionText: string) => {
    if (!meeting || !questionText.trim() || fredLoading) return;
    const q = questionText.trim();
    setRightTab("askfred");
    setFredMessages((prev) => [...prev, { role: "user", text: q }]);
    setFredInput("");
    setFredLoading(true);
    try {
      const res = await api.askFred(meeting.id, q);
      setFredMessages((prev) => [
        ...prev,
        { role: "assistant", text: res.answer, citations: res.citations },
      ]);
    } catch {
      setFredMessages((prev) => [
        ...prev,
        { role: "assistant", text: "Sorry, I had trouble querying this meeting." },
      ]);
    } finally {
      setFredLoading(false);
    }
  };

  const allComments = useMemo(() => {
    if (!meeting) return [];
    return meeting.transcript_segments.flatMap((seg) =>
      seg.comments.map((c) => ({ ...c, seg }))
    );
  }, [meeting]);

  const speakerColorMap = useMemo(() => {
    const map: Record<string, string> = {};
    meeting?.participants.forEach((p) => {
      map[p.name] = p.avatar_color;
    });
    return map;
  }, [meeting]);

  if (loading) {
    return (
      <AppShell compactRail pageTitle="Loading meeting...">
        <div className="p-8 max-w-7xl mx-auto w-full space-y-4">
          <div className="h-10 w-72 rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 h-[65vh]">
            <div className="lg:col-span-5 rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
            <div className="lg:col-span-7 rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
          </div>
        </div>
      </AppShell>
    );
  }

  if (!meeting) {
    return (
      <AppShell compactRail pageTitle="Meeting Not Found">
        <div className="p-12 text-center">
          <h2 className="text-lg font-semibold">Meeting not found</h2>
          <Link href="/" className="text-sm text-[#5B45F8] hover:underline mt-2 inline-block">
            ← Back to Meetings Library
          </Link>
        </div>
      </AppShell>
    );
  }

  const activeSeg = meeting.transcript_segments.find((s) => s.id === activeSegmentId);
  const completedCount = meeting.action_items.filter((a) => a.is_completed).length;
  const hostColor = meeting.participants[0]?.avatar_color || "#5B45F8";
  const fromParam = searchParams.get("from");
  const backHref =
    fromParam === "home"
      ? "/home"
      : fromParam === "calendar"
        ? "/calendar"
        : fromParam === "ai-skills"
          ? "/ai-skills"
          : fromParam === "profile"
            ? "/profile"
            : "/";

  return (
    <AppShell
      compactRail
      pageTitle={`#All Meetings / ${meeting.title}`}
      hideMobileNav
      headerRight={
        <div className="flex items-center gap-1.5">
          <Link
            href={backHref}
            aria-label="Back"
            className="lg:hidden p-1.5 rounded-lg border border-[#E5E7EB] dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <button
            onClick={() => setMeetingInfoOpen(true)}
            className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E5E7EB] dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
            title="Meeting Info"
          >
            <Info className="w-3.5 h-3.5 text-slate-500" />
            Info
          </button>

          <button
            onClick={() => setShareOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#5B45F8] hover:bg-[#4B36E0] text-white text-xs font-semibold transition"
          >
            <Share2 className="w-3.5 h-3.5" />
            Share
          </button>

          <div className="relative">
            <button
              onClick={() => setMoreMenuOpen((o) => !o)}
              className="p-1.5 rounded-lg border border-[#E5E7EB] dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
              aria-label="Meeting options"
            >
              <MoreHorizontal className="w-4 h-4" />
            </button>
            {moreMenuOpen && (
              <div className="absolute right-0 mt-1.5 w-48 rounded-xl border border-[#EAECF0] dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xl py-1 z-50 text-xs">
                <button
                  onClick={() => {
                    setMoreMenuOpen(false);
                    setMeetingInfoOpen(true);
                  }}
                  className="w-full text-left px-3.5 py-2 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2"
                >
                  <Info className="w-3.5 h-3.5" /> Meeting info
                </button>
                <button
                  onClick={() => {
                    setMoreMenuOpen(false);
                    setEditOpen(true);
                  }}
                  className="w-full text-left px-3.5 py-2 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2"
                >
                  <Pencil className="w-3.5 h-3.5" /> Rename / Edit metadata
                </button>
                <a
                  href={api.getExportUrl(meeting.id, "md")}
                  onClick={() => setMoreMenuOpen(false)}
                  className="block px-3.5 py-2 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  Download Markdown (.md)
                </a>
                <a
                  href={api.getExportUrl(meeting.id, "txt")}
                  onClick={() => setMoreMenuOpen(false)}
                  className="block px-3.5 py-2 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  Download Text (.txt)
                </a>
                <button
                  onClick={() => {
                    setMoreMenuOpen(false);
                    window.print();
                  }}
                  className="w-full text-left px-3.5 py-2 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  Print / Save PDF
                </button>
                <div className="my-1 border-t border-slate-100 dark:border-slate-800" />
                <button
                  onClick={() => {
                    setMoreMenuOpen(false);
                    setDeleteOpen(true);
                  }}
                  className="w-full text-left px-3.5 py-2 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 flex items-center gap-2"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Delete meeting
                </button>
              </div>
            )}
          </div>
        </div>
      }
    >
      <div className="flex-1 flex flex-col min-h-0 h-[calc(100vh-3.5rem)]">
        {/* Mobile Black Media Player at Top (Images 5-11) */}
        <div className="lg:hidden shrink-0">
          {isVideoMedia && hasRealAudio && (
            <video
              ref={videoRef}
              src={mediaSrc}
              className="w-full max-h-44 bg-black"
              onLoadedMetadata={(e) => {
                if (Number.isFinite(e.currentTarget.duration)) {
                  setMediaDuration(e.currentTarget.duration);
                }
              }}
              onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
              onEnded={() => setIsPlaying(false)}
              onError={() => setAudioFailed(true)}
            />
          )}
          <MediaPlayer
            variant="mobile"
            currentTime={currentTime}
            duration={effectiveDuration}
            isPlaying={isPlaying}
            playbackRate={playbackRate}
            muted={muted}
            hasRealAudio={hasRealAudio}
            isVideo={isVideoMedia}
            activeSpeaker={activeSeg?.speaker_name}
            exportUrl={api.getExportUrl(meeting.id, "md")}
            onTogglePlay={() => setIsPlaying((p) => !p)}
            onSeek={handleSeek}
            onChangeRate={(r) => setPlaybackRate(r)}
            onToggleMute={() => setMuted((m) => !m)}
          />
        </div>

        {/* Main Notepad Body: Far-left Smart Search Rail + Center Notes + Right Transcript */}
        <div className="flex-1 min-h-0 flex overflow-hidden">
          {/* Far-left Notepad Tool Rail (matching notepad_1.png & notepad_2.png) */}
          <div className="w-11 shrink-0 border-r border-[#EAECF0] dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col items-center py-3 gap-2">
            <Link
              href={backHref}
              title="Back"
              aria-label="Back to originating page"
              className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <button
              onClick={() => setSmartSearchOpen((o) => !o)}
              title="Smart Search & Conversation Intelligence"
              className={`p-2 rounded-lg transition ${
                smartSearchOpen
                  ? "bg-[#F1EFFD] text-[#5B45F8]"
                  : "text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              }`}
            >
              <BarChart3 className="w-4 h-4" />
            </button>
            <button
              onClick={() => setRightTab("soundbites")}
              title="Soundbites & Notes"
              className={`p-2 rounded-lg transition ${
                rightTab === "soundbites"
                  ? "bg-[#F1EFFD] text-[#5B45F8]"
                  : "text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              }`}
            >
              <Scissors className="w-4 h-4" />
            </button>
          </div>

          {/* Collapsible Smart Search / Conversation Intelligence Drawer (matching notepad_2.png) */}
          {smartSearchOpen && (
            <aside className="w-64 shrink-0 border-r border-[#EAECF0] dark:border-slate-800 bg-white dark:bg-slate-900 overflow-y-auto p-4 space-y-5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">Smart Search</h3>
                <button
                  onClick={() => {
                    setAiFilter("");
                    setSmartSearchOpen(false);
                  }}
                  className="text-slate-400 hover:text-slate-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
                  AI Filters
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => setAiFilter((f) => (f === "question" ? "" : "question"))}
                    className={`p-2 rounded-lg border text-left text-xs transition ${
                      aiFilter === "question"
                        ? "border-[#5B45F8] bg-[#F1EFFD] text-[#5B45F8]"
                        : "border-[#EAECF0] dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800"
                    }`}
                  >
                    <div className="font-medium">Questions</div>
                    <div className="text-slate-400 text-[11px]">{intelStats.questions}</div>
                  </button>
                  <button
                    onClick={() => setLeftTab("actions")}
                    className="p-2 rounded-lg border border-[#EAECF0] dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-left text-xs"
                  >
                    <div className="font-medium">Tasks</div>
                    <div className="text-slate-400 text-[11px]">{meeting.action_items.length}</div>
                  </button>
                  <button
                    onClick={() => setAiFilter((f) => (f === "highlighted" ? "" : "highlighted"))}
                    className={`p-2 rounded-lg border text-left text-xs transition ${
                      aiFilter === "highlighted"
                        ? "border-[#5B45F8] bg-[#F1EFFD] text-[#5B45F8]"
                        : "border-[#EAECF0] dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800"
                    }`}
                  >
                    <div className="font-medium">Starred</div>
                    <div className="text-slate-400 text-[11px]">{intelStats.highlighted}</div>
                  </button>
                  <button
                    onClick={() => setRightTab("soundbites")}
                    className="p-2 rounded-lg border border-[#EAECF0] dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-left text-xs"
                  >
                    <div className="font-medium">Clips</div>
                    <div className="text-slate-400 text-[11px]">{allComments.length}</div>
                  </button>
                </div>
              </div>

              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
                  Sentiments
                </p>
                <div className="space-y-1.5 text-xs">
                  <div className="flex items-center justify-between p-2 rounded-lg bg-slate-50 dark:bg-slate-800/60">
                    <span>Neutral</span>
                    <span className="font-semibold text-slate-500">{intelStats.sentiments.neutral}%</span>
                  </div>
                  <div className="flex items-center justify-between p-2 rounded-lg bg-emerald-50/70 dark:bg-emerald-950/30">
                    <span>Positive</span>
                    <span className="font-semibold text-emerald-600">{intelStats.sentiments.positive}%</span>
                  </div>
                </div>
              </div>

              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
                  Speaker Talktime
                </p>
                <div className="space-y-2">
                  {intelStats.talktime.map((sp) => (
                    <div key={sp.speaker} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="truncate font-medium">{sp.speaker}</span>
                        <span className="text-slate-400">{sp.pct}%</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full bg-[#5B45F8]"
                          style={{ width: `${sp.pct}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </aside>
          )}

          {/* Split-Screen Center (Notes) + Right (Transcript/AskFred) */}
          <div className="flex-1 min-w-0 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
            {/* CENTER PANEL: AI Summary, Topics, Action Items */}
            <section className="lg:col-span-6 border-b lg:border-b-0 lg:border-r border-[#EAECF0] dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col min-h-0">
              {/* Centered Pill Switcher (matching notepad_2.png) */}
              <div className="px-5 py-2.5 border-b border-[#EAECF0] dark:border-slate-800 flex items-center justify-between gap-2 shrink-0">
                <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-[#F3F4F6] dark:bg-slate-800">
                  <button
                    onClick={() => setLeftTab("summary")}
                    className={`px-3 py-1 rounded-md text-xs font-semibold transition ${
                      leftTab === "summary"
                        ? "bg-white dark:bg-slate-900 text-[#111827] dark:text-white shadow-2xs"
                        : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                    }`}
                  >
                    Notes
                  </button>
                  <button
                    onClick={() => setLeftTab("topics")}
                    className={`px-3 py-1 rounded-md text-xs font-semibold transition ${
                      leftTab === "topics"
                        ? "bg-white dark:bg-slate-900 text-[#111827] dark:text-white shadow-2xs"
                        : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                    }`}
                  >
                    Topics ({meeting.topics.length})
                  </button>
                  <button
                    onClick={() => setLeftTab("actions")}
                    className={`px-3 py-1 rounded-md text-xs font-semibold transition ${
                      leftTab === "actions"
                        ? "bg-white dark:bg-slate-900 text-[#111827] dark:text-white shadow-2xs"
                        : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                    }`}
                  >
                    Action Items ({completedCount}/{meeting.action_items.length})
                  </button>
                </div>

                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[#EAECF0] dark:border-slate-700 text-[11px] font-medium text-slate-500">
                  <Video className="w-3 h-3" />
                  {meeting.platform}
                </span>
              </div>

              {/* Scrollable Notes Content */}
              <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
                {/* Meeting Title & Host Meta (matching notepad_1.png) */}
                <div>
                  <h1 className="text-xl font-bold text-[#111827] dark:text-white tracking-tight">
                    {meeting.title}
                  </h1>
                  <div className="flex flex-wrap items-center gap-2 mt-2 text-xs text-slate-500 dark:text-slate-400">
                    <span
                      style={{ backgroundColor: hostColor }}
                      className="w-5 h-5 rounded text-[10px] font-bold text-white inline-flex items-center justify-center"
                    >
                      {getInitials(meeting.host_name)}
                    </span>
                    <span className="font-medium text-slate-700 dark:text-slate-300">
                      {meeting.host_name}
                    </span>
                    <span>•</span>
                    <span>{formatMeetingDate(meeting.date)}</span>
                    <span>•</span>
                    <span>{formatDuration(meeting.duration_seconds)}</span>
                    <span>•</span>
                    <span>English (Global)</span>
                  </div>
                </div>

                {isVideoMedia && hasRealAudio && (
                  <div className="hidden lg:block rounded-xl overflow-hidden bg-black">
                    <video
                      ref={videoRef}
                      src={mediaSrc}
                      controls
                      className="w-full max-h-56"
                      onLoadedMetadata={(e) => {
                        if (Number.isFinite(e.currentTarget.duration)) {
                          setMediaDuration(e.currentTarget.duration);
                        }
                      }}
                      onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
                      onEnded={() => setIsPlaying(false)}
                      onError={() => setAudioFailed(true)}
                    />
                  </div>
                )}

                {leftTab === "summary" && (
                  <>
                    {/* General Summary Header */}
                    <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-[#5B45F8] flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5" />
                          General Summary
                        </span>
                        <button
                          onClick={() => {
                            navigator.clipboard?.writeText(meeting.summary_overview || "");
                            toast("Summary copied to clipboard!");
                          }}
                          className="p-1 rounded text-slate-400 hover:text-slate-600"
                          title="Copy summary"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={async () => {
                            if (regenerating) return;
                            setRegenerating(true);
                            try {
                              const updated = await api.regenerateSummary(meeting.id);
                              setMeeting(updated);
                              toast("Summary & topics regenerated from transcript");
                            } catch (err) {
                              toast(
                                err instanceof Error ? err.message : "Failed to regenerate summary",
                                "error"
                              );
                            } finally {
                              setRegenerating(false);
                            }
                          }}
                          disabled={regenerating}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[#E5E7EB] dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50"
                          title="Regenerate summary from current transcript"
                        >
                          <Sparkles className="w-3 h-3" />
                          {regenerating ? "Regenerating..." : "Regenerate"}
                        </button>
                        <button
                          onClick={() => setEditOpen(true)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[#E5E7EB] dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                        >
                          <Pencil className="w-3 h-3" />
                          Edit
                        </button>
                      </div>
                    </div>

                    {!summaryCollapsed && (
                      <StructuredSummary
                        text={meeting.summary_overview || "No summary overview generated yet."}
                        onSeek={seekTo}
                      />
                    )}
                    <button
                      type="button"
                      onClick={() => setSummaryCollapsed((c) => !c)}
                      className="text-xs text-[#6E4AFF] hover:underline"
                    >
                      {summaryCollapsed ? "Expand notes" : "Collapse notes"}
                    </button>

                    {/* Keywords */}
                    <div className="flex flex-wrap gap-1.5">
                      {meeting.tags.map((t) => (
                        <span
                          key={t.id}
                          className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-[#F3F4F6] dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                        >
                          {t.kind === "keyword" ? t.name : `#${t.name}`}
                        </span>
                      ))}
                    </div>

                    {/* Key Chapters */}
                    {meeting.topics.length > 0 && (
                      <div className="space-y-2 pt-2">
                        <h3 className="text-xs font-semibold text-slate-900 dark:text-white">
                          Notes &amp; Chapters
                        </h3>
                        <ul className="space-y-2">
                          {meeting.topics.map((topic) => (
                            <li key={topic.id} className="text-[13px] text-slate-700 dark:text-slate-300">
                              <span className="font-semibold text-slate-900 dark:text-white">
                                • {topic.title}{" "}
                              </span>
                              <button
                                onClick={() => seekTo(topic.timestamp_seconds)}
                                className="text-xs text-[#2563EB] dark:text-blue-400 hover:underline font-mono"
                              >
                                ({formatTimestamp(topic.timestamp_seconds)})
                              </button>
                              {topic.summary && (
                                <p className="text-xs text-slate-500 dark:text-slate-400 pl-3 mt-0.5">
                                  {topic.summary}
                                </p>
                              )}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Action Items Preview with AskFred Quick Actions (matching notepad_2.png) */}
                    <div className="space-y-2.5 pt-2">
                      <div className="flex items-center justify-between">
                        <h3 className="text-xs font-semibold text-slate-900 dark:text-white">
                          Action items
                        </h3>
                        <button
                          onClick={() => setLeftTab("actions")}
                          className="text-xs text-[#5B45F8] hover:underline"
                        >
                          Manage all ({meeting.action_items.length})
                        </button>
                      </div>

                      <div className="p-2.5 rounded-lg border border-[#EAECF0] dark:border-slate-800 bg-[#F9FAFB] dark:bg-slate-800/40 text-xs text-slate-600 dark:text-slate-300 flex items-center gap-2">
                        <Sparkles className="w-3.5 h-3.5 text-[#5B45F8] shrink-0" />
                        <span>
                          This call has <strong>{meeting.action_items.length} to dos</strong>,
                          AskFred can help draft follow-ups.
                        </span>
                      </div>

                      <div className="space-y-2">
                        {meeting.action_items.map((item) => (
                          <div
                            key={item.id}
                            className="flex items-start justify-between gap-2 text-[13px] py-1"
                          >
                            <div className="flex items-start gap-2 min-w-0">
                              <button
                                onClick={() => handleToggleActionItem(item)}
                                className="mt-0.5 text-[#5B45F8] shrink-0"
                              >
                                {item.is_completed ? (
                                  <CheckSquare className="w-4 h-4 text-emerald-500" />
                                ) : (
                                  <Square className="w-4 h-4" />
                                )}
                              </button>
                              <span
                                className={
                                  item.is_completed
                                    ? "line-through text-slate-400"
                                    : "text-slate-700 dark:text-slate-200"
                                }
                              >
                                {item.text}
                                {item.assignee && (
                                  <span className="text-xs text-slate-400 ml-1.5">
                                    (@{item.assignee})
                                  </span>
                                )}
                              </span>
                            </div>

                            <button
                              onClick={() =>
                                sendFredQuestion(`Draft a quick follow-up for: ${item.text}`)
                              }
                              className="text-[11px] font-semibold text-[#5B45F8] hover:underline shrink-0"
                            >
                              ✦ Draft
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                )}

                {leftTab === "topics" && (
                  <div className="space-y-3">
                    {meeting.topics.map((topic, i) => (
                      <button
                        key={topic.id}
                        onClick={() => seekTo(topic.timestamp_seconds)}
                        className="w-full text-left p-3.5 rounded-xl border border-[#EAECF0] dark:border-slate-800 hover:border-[#5B45F8] transition space-y-1"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-[#5B45F8]">
                            Topic {i + 1}
                          </span>
                          <span className="text-xs font-mono text-[#2563EB] dark:text-blue-400">
                            {formatTimestamp(topic.timestamp_seconds)}
                          </span>
                        </div>
                        <div className="text-sm font-semibold">{topic.title}</div>
                        {topic.summary && (
                          <p className="text-xs text-slate-500 dark:text-slate-400">{topic.summary}</p>
                        )}
                      </button>
                    ))}
                  </div>
                )}

                {leftTab === "actions" && (
                  <div className="space-y-4">
                    <form
                      onSubmit={handleAddActionItem}
                      className="p-3 rounded-xl border border-[#EAECF0] dark:border-slate-800 bg-[#F9FAFB] dark:bg-slate-800/40 space-y-2"
                    >
                      <input
                        type="text"
                        value={newActionText}
                        onChange={(e) => setNewActionText(e.target.value)}
                        placeholder="Add a new action item..."
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs focus:outline-none focus:ring-2 focus:ring-[#5B45F8]"
                      />
                      <div className="flex flex-wrap gap-2">
                        <input
                          type="text"
                          value={newActionAssignee}
                          onChange={(e) => setNewActionAssignee(e.target.value)}
                          placeholder="Assignee"
                          className="flex-1 min-w-[110px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                        />
                        <input
                          type="text"
                          value={newActionDue}
                          onChange={(e) => setNewActionDue(e.target.value)}
                          placeholder="Due (e.g., Dec 20)"
                          className="w-28 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                        />
                        <button
                          type="submit"
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#5B45F8] text-white text-xs font-semibold"
                        >
                          <Plus className="w-3.5 h-3.5" /> Add
                        </button>
                      </div>
                    </form>

                    <div className="space-y-2">
                      {meeting.action_items.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-start gap-2.5 p-3 rounded-xl border border-[#EAECF0] dark:border-slate-800"
                        >
                          <button
                            onClick={() => handleToggleActionItem(item)}
                            className="mt-0.5 text-[#5B45F8] shrink-0"
                          >
                            {item.is_completed ? (
                              <CheckSquare className="w-4 h-4 text-emerald-500" />
                            ) : (
                              <Square className="w-4 h-4" />
                            )}
                          </button>

                          <div className="flex-1 min-w-0">
                            {editingActionId === item.id ? (
                              <div className="space-y-2">
                                <input
                                  type="text"
                                  aria-label="Edit action item title"
                                  value={editingActionText}
                                  onChange={(e) => setEditingActionText(e.target.value)}
                                  placeholder="Action item title *"
                                  className="w-full px-2.5 py-1.5 rounded border border-[#5B45F8] bg-white dark:bg-slate-950 text-xs"
                                  autoFocus
                                />
                                <div className="flex flex-wrap items-center gap-2">
                                  <input
                                    type="text"
                                    aria-label="Edit action item assignee"
                                    value={editingActionAssignee}
                                    onChange={(e) => setEditingActionAssignee(e.target.value)}
                                    placeholder="Assignee (optional)"
                                    className="flex-1 min-w-[110px] px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                                  />
                                  <input
                                    type="text"
                                    aria-label="Edit action item due date"
                                    value={editingActionDue}
                                    onChange={(e) => setEditingActionDue(e.target.value)}
                                    placeholder="Due date (e.g., 2026-12-20)"
                                    className="w-40 px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                                  />
                                </div>
                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => handleSaveActionEdit(item.id)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#5B45F8] hover:bg-[#4F39E8] text-white text-xs font-medium"
                                  >
                                    <Check className="w-3.5 h-3.5" /> Save
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setEditingActionId(null)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 text-xs text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                                  >
                                    <X className="w-3.5 h-3.5" /> Cancel
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <>
                                <p
                                  className={`text-sm ${
                                    item.is_completed
                                      ? "line-through text-slate-400"
                                      : "text-slate-800 dark:text-slate-100"
                                  }`}
                                >
                                  {item.text}
                                </p>
                                <div className="flex items-center gap-2 mt-1 text-xs text-slate-400">
                                  {item.assignee && <span>@{item.assignee}</span>}
                                  {item.due_date && <span>• Due {item.due_date}</span>}
                                </div>
                              </>
                            )}
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              onClick={() => {
                                setEditingActionId(item.id);
                                setEditingActionText(item.text);
                                setEditingActionAssignee(item.assignee || "");
                                setEditingActionDue(item.due_date || "");
                              }}
                              title="Edit task"
                              aria-label="Edit task"
                              className="p-1 rounded text-slate-400 hover:text-[#5B45F8]"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteActionItem(item.id)}
                              title="Delete task"
                              aria-label="Delete task"
                              className="p-1 rounded text-slate-400 hover:text-rose-600"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </section>

            {/* RIGHT PANEL: Transcript, AskFred, Soundbites */}
            <section className="lg:col-span-6 bg-white dark:bg-slate-900 flex flex-col min-h-0 relative">
              {/* Right Tabs (matching notepad_1.png) */}
              <div className="px-5 pt-2 border-b border-[#EAECF0] dark:border-slate-800 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-4">
                  <button
                    onClick={() => setRightTab("transcript")}
                    className={`pb-2.5 text-xs font-semibold border-b-2 transition ${
                      rightTab === "transcript"
                        ? "border-[#5B45F8] text-[#5B45F8]"
                        : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                    }`}
                  >
                    Transcript
                  </button>
                  <button
                    onClick={() => setRightTab("askfred")}
                    className={`pb-2.5 text-xs font-semibold border-b-2 transition flex items-center gap-1.5 ${
                      rightTab === "askfred"
                        ? "border-[#5B45F8] text-[#5B45F8]"
                        : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#5B45F8]" />
                    AskFred
                  </button>
                  <button
                    onClick={() => setRightTab("soundbites")}
                    className={`pb-2.5 text-xs font-semibold border-b-2 transition flex items-center gap-1.5 ${
                      rightTab === "soundbites"
                        ? "border-[#5B45F8] text-[#5B45F8]"
                        : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                    }`}
                  >
                    Soundbites ({allComments.length})
                  </button>
                </div>
              </div>

              {rightTab === "transcript" && (
                <>
                  {/* Find or Replace Bar (matching notepad_1.png) */}
                  <div className="px-5 py-2.5 border-b border-[#EAECF0] dark:border-slate-800 flex flex-wrap items-center gap-2 shrink-0">
                    <div className="relative flex-1 min-w-[180px]">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={transcriptQuery}
                        onChange={(e) => {
                          setTranscriptQuery(e.target.value);
                          setMatchCursor(0);
                        }}
                        placeholder="Find or Replace"
                        className="w-full pl-8 pr-8 py-1.5 rounded-lg border border-[#E5E7EB] dark:border-slate-700 bg-[#F9FAFB] dark:bg-slate-950 text-xs focus:outline-none focus:ring-2 focus:ring-[#5B45F8]"
                      />
                      {transcriptQuery && (
                        <button
                          onClick={() => setTranscriptQuery("")}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    {transcriptQuery.trim() && (
                      <div className="flex items-center gap-1 text-xs text-slate-500">
                        <span>
                          {matchedSegmentIds.length > 0
                            ? `${matchCursor + 1} / ${matchedSegmentIds.length}`
                            : "0"}
                        </span>
                        <button
                          onClick={() => jumpToMatch(matchCursor - 1)}
                          disabled={matchedSegmentIds.length === 0}
                          className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
                        >
                          <ChevronUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => jumpToMatch(matchCursor + 1)}
                          disabled={matchedSegmentIds.length === 0}
                          className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
                        >
                          <ChevronDown className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}

                    <select
                      value={speakerFilter}
                      onChange={(e) => setSpeakerFilter(e.target.value)}
                      className="px-2.5 py-1.5 rounded-lg border border-[#E5E7EB] dark:border-slate-700 bg-[#F9FAFB] dark:bg-slate-950 text-xs"
                      aria-label="Filter by speaker"
                    >
                      <option value="">All Speakers</option>
                      {Array.from(
                        new Set(meeting.transcript_segments.map((s) => s.speaker_name))
                      ).map((sp) => (
                        <option key={sp} value={sp}>
                          {sp}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Clean Borderless Fireflies Transcript Blocks (matching notepad_1.png) */}
                  <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
                    {aiFilter && (
                      <div className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-[#F1EFFD] text-[#5B45F8] text-xs">
                        <span>Filtered by: {aiFilter}</span>
                        <button onClick={() => setAiFilter("")} className="underline">
                          Clear
                        </button>
                      </div>
                    )}

                    {visibleSegments.length === 0 && (
                      <div className="p-4 rounded-xl border border-[#EAECF0] dark:border-[#2C2C36] bg-[#F9FAFB] dark:bg-[#141418] space-y-2.5">
                        <p className="text-xs font-medium text-slate-600 dark:text-zinc-300">
                          {meeting.processing_error ||
                            "No transcript segments yet. Paste transcript text below to generate notes and action items:"}
                        </p>
                        <textarea
                          rows={4}
                          value={attachText}
                          onChange={(e) => setAttachText(e.target.value)}
                          placeholder="[00:00] Speaker 1: Paste transcript lines here..."
                          className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#2C2C36] bg-white dark:bg-[#1A1A20] text-xs font-mono"
                        />
                        <button
                          type="button"
                          disabled={attaching || !attachText.trim()}
                          onClick={async () => {
                            setAttaching(true);
                            try {
                              const updated = await api.attachTranscript(meeting.id, attachText);
                              setMeeting(updated);
                              setAttachText("");
                              toast("Transcript attached and summary generated!");
                            } catch (err) {
                              toast(
                                err instanceof Error ? err.message : "Failed to attach transcript",
                                "error"
                              );
                            } finally {
                              setAttaching(false);
                            }
                          }}
                          className="px-3.5 py-1.5 rounded-lg bg-[#6E4AFF] text-white text-xs font-semibold disabled:opacity-50"
                        >
                          {attaching ? "Processing..." : "Attach Transcript & Generate Notes"}
                        </button>
                      </div>
                    )}

                    {visibleSegments.map((seg) => {
                      const isActive = seg.id === activeSegmentId;
                      const avatarColor = speakerColorMap[seg.speaker_name] || "#5B45F8";

                      return (
                        <div
                          key={seg.id}
                          ref={(el) => {
                            segmentRefs.current[seg.id] = el;
                          }}
                          onClick={() => {
                            if (editingSegId !== seg.id) handleSeek(seg.start_time);
                          }}
                          className={`group rounded-lg px-3 py-2 transition cursor-pointer border-l-2 ${
                            isActive
                              ? "border-[#5B45F8] bg-[#F1EFFD]/50 dark:bg-indigo-950/30"
                              : "border-transparent hover:bg-slate-50 dark:hover:bg-slate-800/40"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span
                                style={{ backgroundColor: avatarColor }}
                                className="w-5 h-5 rounded text-[10px] font-bold text-white flex items-center justify-center shrink-0"
                              >
                                {getInitials(seg.speaker_name)}
                              </span>
                              <span className="text-xs font-semibold text-[#111827] dark:text-white">
                                <HighlightedText text={seg.speaker_name} query={transcriptQuery} />
                              </span>
                              <span className="text-slate-300">•</span>
                              <span className="text-xs font-mono text-[#2563EB] dark:text-blue-400 hover:underline">
                                {formatTimestamp(seg.start_time)}
                              </span>
                              {seg.is_highlighted && (
                                <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                              )}
                            </div>

                            <div
                              className="flex items-center gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <button
                                onClick={() => handleToggleHighlight(seg)}
                                className="p-1 rounded hover:bg-slate-200/70 dark:hover:bg-slate-700 text-slate-400 hover:text-amber-500"
                                title="Highlight"
                              >
                                <Star
                                  className={`w-3.5 h-3.5 ${
                                    seg.is_highlighted ? "text-amber-500 fill-amber-500" : ""
                                  }`}
                                />
                              </button>
                              <button
                                onClick={() => {
                                  setCommentTargetSegId(seg.id);
                                  setCommentIsSoundbite(false);
                                }}
                                className="p-1 rounded hover:bg-slate-200/70 dark:hover:bg-slate-700 text-slate-400 hover:text-[#5B45F8]"
                                title="Comment or clip soundbite"
                              >
                                <MessageSquarePlus className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => {
                                  setEditingSegId(seg.id);
                                  setEditingSegSpeaker(seg.speaker_name);
                                  setEditingSegText(seg.text);
                                }}
                                className="p-1 rounded hover:bg-slate-200/70 dark:hover:bg-slate-700 text-slate-400 hover:text-[#5B45F8]"
                                title="Edit segment"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          {editingSegId === seg.id ? (
                            <div className="mt-2 space-y-2 pl-7" onClick={(e) => e.stopPropagation()}>
                              <input
                                type="text"
                                value={editingSegSpeaker}
                                onChange={(e) => setEditingSegSpeaker(e.target.value)}
                                className="w-48 px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-medium"
                              />
                              <textarea
                                rows={2}
                                value={editingSegText}
                                onChange={(e) => setEditingSegText(e.target.value)}
                                className="w-full px-2.5 py-1.5 rounded border border-[#5B45F8] bg-white dark:bg-slate-950 text-sm"
                              />
                              <div className="flex justify-end gap-2">
                                <button
                                  onClick={() => setEditingSegId(null)}
                                  className="px-2.5 py-1 text-xs text-slate-500"
                                >
                                  Cancel
                                </button>
                                <button
                                  onClick={() => handleSaveSegmentEdit(seg.id)}
                                  className="px-2.5 py-1 text-xs font-semibold bg-[#5B45F8] text-white rounded"
                                >
                                  Save
                                </button>
                              </div>
                            </div>
                          ) : (
                            <p className="mt-1 text-[13.5px] text-slate-700 dark:text-slate-200 leading-relaxed pl-7">
                              <HighlightedText text={seg.text} query={transcriptQuery} />
                            </p>
                          )}

                          {seg.comments.length > 0 && (
                            <div className="mt-2 pl-7 space-y-1" onClick={(e) => e.stopPropagation()}>
                              {seg.comments.map((c) => (
                                <div
                                  key={c.id}
                                  className={`flex items-start justify-between gap-2 px-2.5 py-1 rounded-md text-xs ${
                                    c.is_soundbite
                                      ? "bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200"
                                      : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                                  }`}
                                >
                                  <div>
                                    {c.is_soundbite && (
                                      <span className="inline-flex items-center gap-1 font-semibold mr-1.5">
                                        <Scissors className="w-3 h-3" />
                                        {c.soundbite_title || "Soundbite"}:
                                      </span>
                                    )}
                                    <span>{c.content}</span>
                                  </div>
                                  <button
                                    onClick={() => handleDeleteComment(seg.id, c.id)}
                                    className="text-slate-400 hover:text-rose-500 shrink-0"
                                  >
                                    <X className="w-3 h-3" />
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}

                          {commentTargetSegId === seg.id && (
                            <form
                              onSubmit={handleAddComment}
                              onClick={(e) => e.stopPropagation()}
                              className="mt-2.5 ml-7 p-3 rounded-lg border border-[#C7D2FE] dark:border-indigo-800 bg-white dark:bg-slate-950 space-y-2"
                            >
                              <label className="flex items-center gap-1.5 text-xs cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={commentIsSoundbite}
                                  onChange={(e) => setCommentIsSoundbite(e.target.checked)}
                                />
                                <Scissors className="w-3.5 h-3.5 text-amber-500" />
                                Clip as Soundbite
                              </label>
                              {commentIsSoundbite && (
                                <input
                                  type="text"
                                  value={soundbiteTitle}
                                  onChange={(e) => setSoundbiteTitle(e.target.value)}
                                  placeholder="Soundbite title"
                                  className="w-full px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs"
                                />
                              )}
                              <input
                                type="text"
                                value={commentContent}
                                onChange={(e) => setCommentContent(e.target.value)}
                                placeholder="Write a comment or note..."
                                className="w-full px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs"
                                autoFocus
                              />
                              <div className="flex justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() => setCommentTargetSegId(null)}
                                  className="px-2.5 py-1 text-xs text-slate-500"
                                >
                                  Cancel
                                </button>
                                <button
                                  type="submit"
                                  className="px-3 py-1 rounded text-xs font-semibold bg-[#5B45F8] text-white"
                                >
                                  Save
                                </button>
                              </div>
                            </form>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Floating "Sync with audio" Pill (matching notepad_1.png) */}
                  {activeSegmentId && (
                    <button
                      onClick={() =>
                        segmentRefs.current[activeSegmentId]?.scrollIntoView({
                          behavior: "smooth",
                          block: "center",
                        })
                      }
                      className="absolute bottom-4 right-5 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#EAECF0] dark:border-slate-700 bg-white dark:bg-slate-900 shadow-md text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 transition"
                    >
                      <ArrowUp className="w-3 h-3" />
                      Sync with audio
                    </button>
                  )}
                </>
              )}

              {rightTab === "askfred" && (
                <div className="flex-1 flex flex-col min-h-0">
                  <div className="flex-1 overflow-y-auto p-5 space-y-4">
                    <div className="flex flex-wrap gap-2">
                      {[
                        "Summarize key decisions",
                        "What are the action items?",
                        "Who attended this meeting?",
                      ].map((prompt) => (
                        <button
                          key={prompt}
                          onClick={() => sendFredQuestion(prompt)}
                          className="px-3 py-1.5 rounded-lg text-xs font-medium border border-[#EAECF0] dark:border-slate-700 bg-[#F9FAFB] dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-[#5B45F8] transition"
                        >
                          {prompt}
                        </button>
                      ))}
                    </div>

                    {fredMessages.map((msg, idx) => (
                      <div
                        key={idx}
                        className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                      >
                        <div
                          className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm whitespace-pre-line ${
                            msg.role === "user"
                              ? "bg-[#5B45F8] text-white"
                              : "bg-[#F9FAFB] dark:bg-slate-800/70 border border-[#EAECF0] dark:border-slate-700 text-slate-800 dark:text-slate-200"
                          }`}
                        >
                          {msg.text}
                          {msg.citations && msg.citations.length > 0 && (
                            <div className="mt-2.5 pt-2 border-t border-slate-200/70 dark:border-slate-700 flex flex-wrap gap-1.5">
                              {msg.citations.map((cit, i) => (
                                <button
                                  key={i}
                                  onClick={() => seekTo(cit.start_time)}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#F1EFFD] dark:bg-indigo-950 text-[#5B45F8] dark:text-indigo-300 text-[11px] font-medium hover:underline"
                                >
                                  <Bookmark className="w-3 h-3" />
                                  {cit.speaker} ({cit.timestamp})
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                    {fredLoading && (
                      <div className="text-xs text-slate-400 italic">AskFred is thinking...</div>
                    )}
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      sendFredQuestion(fredInput);
                    }}
                    className="p-4 border-t border-[#EAECF0] dark:border-slate-800 flex items-center gap-2"
                  >
                    <input
                      type="text"
                      value={fredInput}
                      onChange={(e) => setFredInput(e.target.value)}
                      placeholder="Ask anything about this meeting..."
                      className="flex-1 px-3.5 py-2 rounded-xl border border-[#E5E7EB] dark:border-slate-700 bg-[#F9FAFB] dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-[#5B45F8]"
                    />
                    <button
                      type="submit"
                      disabled={fredLoading || !fredInput.trim()}
                      className="p-2.5 rounded-xl bg-[#5B45F8] hover:bg-[#4B36E0] text-white disabled:opacity-50 transition"
                    >
                      <Send className="w-4 h-4" />
                    </button>
                  </form>
                </div>
              )}

              {rightTab === "soundbites" && (
                <div className="flex-1 overflow-y-auto p-5 space-y-3">
                  {allComments.length === 0 ? (
                    <div className="text-center py-12 text-sm text-slate-500">
                      No soundbites or comments yet. Hover any transcript line to clip a soundbite.
                    </div>
                  ) : (
                    allComments.map((item) => (
                      <div
                        key={item.id}
                        className="p-4 rounded-xl border border-[#EAECF0] dark:border-slate-800 space-y-2"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
                            <Scissors className="w-3.5 h-3.5" />
                            {item.is_soundbite ? item.soundbite_title || "Soundbite" : "Comment"}
                          </span>
                          <button
                            onClick={() => seekTo(item.seg.start_time)}
                            className="text-xs font-mono text-[#2563EB] dark:text-blue-400 hover:underline"
                          >
                            {formatTimestamp(item.seg.start_time)}
                          </button>
                        </div>
                        <p className="text-sm text-slate-800 dark:text-slate-100">{item.content}</p>
                        <p className="text-xs text-slate-400 italic">
                          On {item.seg.speaker_name}: &ldquo;{item.seg.text}&rdquo;
                        </p>
                      </div>
                    ))
                  )}
                </div>
              )}
            </section>
          </div>
        </div>

        {/* Hidden HTML5 Audio Element when meeting has audio media_path */}
        {hasRealAudio && !isVideoMedia && (
          <audio
            ref={audioRef}
            src={mediaSrc}
            preload="metadata"
            onLoadedMetadata={(e) => {
              if (Number.isFinite(e.currentTarget.duration)) {
                setMediaDuration(e.currentTarget.duration);
              }
            }}
            onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
            onEnded={() => setIsPlaying(false)}
            onError={() => {
              setAudioFailed(true);
              toast("Media file unavailable; switched to simulated playback", "info");
            }}
          />
        )}

        {/* Desktop Pinned Bottom Media Player Bar */}
        <div className="hidden lg:block">
          <MediaPlayer
            variant="desktop"
            currentTime={currentTime}
            duration={effectiveDuration}
            isPlaying={isPlaying}
            playbackRate={playbackRate}
            muted={muted}
            hasRealAudio={hasRealAudio}
            isVideo={isVideoMedia}
            activeSpeaker={activeSeg?.speaker_name}
            exportUrl={api.getExportUrl(meeting.id, "md")}
            onTogglePlay={() => setIsPlaying((p) => !p)}
            onSeek={handleSeek}
            onChangeRate={(r) => setPlaybackRate(r)}
            onToggleMute={() => setMuted((m) => !m)}
            onHighlightActive={activeSeg ? () => handleToggleHighlight(activeSeg) : undefined}
          />
        </div>

        {/* Mobile Floating AskFred Button (Images 5-9) */}
        <button
          type="button"
          onClick={() => setRightTab("askfred")}
          aria-label="Open AskFred AI"
          title="AskFred AI"
          className="lg:hidden fixed bottom-5 right-4 z-40 w-11 h-11 rounded-2xl bg-[#EDE9FE] dark:bg-[#23203A] border border-[#C4B5FD] dark:border-[#4C3F91] text-[#6E4AFF] dark:text-[#A78BFA] shadow-lg flex items-center justify-center"
        >
          <Sparkles className="w-5 h-5" />
        </button>
      </div>

      <EditMeetingModal
        open={editOpen}
        meeting={meeting}
        onClose={() => setEditOpen(false)}
        onUpdated={(updated) => setMeeting(updated)}
      />

      <DeleteMeetingModal
        open={deleteOpen}
        meetingTitle={meeting.title}
        onClose={() => setDeleteOpen(false)}
        onConfirm={async () => {
          await api.deleteMeeting(meeting.id);
          toast(`Deleted "${meeting.title}"`);
          router.push("/");
        }}
      />

      {/* Meeting Info Modal (matching meeting_info_3.png) */}
      {meetingInfoOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-[#EAECF0] dark:border-slate-800 shadow-2xl p-6 space-y-5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-[#111827] dark:text-white">
                  {meeting.title}
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  {meeting.host_name} • {formatMeetingDate(meeting.date)} • English (Global)
                </p>
              </div>
              <button
                onClick={() => setMeetingInfoOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="flex items-start gap-4">
                <div className="w-24 text-xs font-medium text-slate-500 flex items-center gap-1.5 pt-1">
                  Attended <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                </div>
                <div className="flex-1 space-y-2.5">
                  {meeting.participants.map((p) => (
                    <div key={p.id} className="flex items-center gap-2.5">
                      <span
                        style={{ backgroundColor: p.avatar_color }}
                        className="w-6 h-6 rounded text-[11px] font-bold text-white flex items-center justify-center shrink-0"
                      >
                        {getInitials(p.name)}
                      </span>
                      <div className="leading-tight">
                        <div className="text-xs font-semibold">{p.name}</div>
                        <div className="text-[11px] text-slate-400">
                          00:00 → {formatTimestamp(meeting.duration_seconds)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-start gap-4 pt-3 border-t border-slate-100 dark:border-slate-800">
                <div className="w-24 text-xs font-medium text-slate-500 pt-1">Invited</div>
                <div className="flex-1 space-y-2">
                  {meeting.participants.map((p) => (
                    <div key={p.id} className="flex items-center gap-2.5">
                      <span
                        style={{ backgroundColor: p.avatar_color }}
                        className="w-6 h-6 rounded text-[11px] font-bold text-white flex items-center justify-center shrink-0"
                      >
                        {getInitials(p.name)}
                      </span>
                      <div className="text-xs">
                        <span className="font-medium">{p.name}</span>
                        {p.role === "Host" && (
                          <span className="ml-1.5 text-[11px] text-slate-400">(Host)</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Share Placeholder Modal */}
      {shareOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-6">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-semibold">Share &amp; Team Collaboration</h3>
              <button
                onClick={() => setShareOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Team permissions &amp; workspace sharing are{" "}
              <span className="font-semibold text-amber-600 dark:text-amber-400">Coming Soon</span>.
              Copy the direct meeting link below:
            </p>
            <div className="mt-4 flex gap-2">
              <input
                type="text"
                readOnly
                value={typeof window !== "undefined" ? window.location.href : ""}
                className="flex-1 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
              />
              <button
                onClick={() => {
                  navigator.clipboard?.writeText(window.location.href);
                  toast("Link copied to clipboard!");
                  setShareOpen(false);
                }}
                className="px-4 py-2 rounded-lg bg-[#5B45F8] text-white text-xs font-semibold"
              >
                Copy Link
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}

export default function MeetingDetailPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-slate-500">Loading meeting notepad...</div>}>
      <MeetingDetailContent />
    </Suspense>
  );
}
