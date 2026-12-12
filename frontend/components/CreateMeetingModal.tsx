"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  FileAudio,
  FileText,
  Info,
  Link2,
  Loader2,
  Mic,
  Pause,
  Play,
  Plus,
  Square,
  Upload,
  Video,
  X,
} from "lucide-react";
import { api } from "@/lib/api";
import { formatTimestamp } from "@/lib/format";
import type { MeetingDetail } from "@/lib/types";
import { useToast } from "./ToastContext";

export type CaptureTab = "live" | "record" | "media" | "transcript";

interface Props {
  open: boolean;
  initialTab?: CaptureTab;
  onClose: () => void;
  onCreated: (meeting: MeetingDetail) => void;
}

const SAMPLE_TRANSCRIPT = `[00:00] Richa Kadian: Thanks everyone for joining our sprint planning session.
[00:18] Sarah Chen: Let's prioritize the transcript search bar and export workflow this week.
[00:40] Marcus Vance: I will optimize the SQLite search query and add unit tests by Thursday.
[01:05] Richa Kadian: Great, please share the staging link once deployed.`;

const LANGUAGES = [
  "English (Global)",
  "English (US)",
  "English (UK)",
  "Spanish",
  "French",
  "German",
];

function validateMeetingUrl(raw: string): { valid: boolean; platform: string; reason?: string } {
  const trimmed = raw.trim();
  if (!trimmed) return { valid: false, platform: "" };
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { valid: false, platform: "", reason: "Enter a valid https:// meeting URL." };
  }
  if (parsed.protocol !== "https:") {
    return { valid: false, platform: "", reason: "Only secure https:// meeting URLs are allowed." };
  }
  const host = parsed.hostname.toLowerCase();
  if (host === "meet.google.com" && parsed.pathname.length > 1) {
    return { valid: true, platform: "Google Meet" };
  }
  if ((host === "zoom.us" || host.endsWith(".zoom.us")) && parsed.pathname.length > 1) {
    return { valid: true, platform: "Zoom" };
  }
  if (
    (host === "teams.microsoft.com" || host === "teams.live.com") &&
    parsed.pathname.length > 1
  ) {
    return { valid: true, platform: "Microsoft Teams" };
  }
  return {
    valid: false,
    platform: "",
    reason: "Enter a valid Google Meet, Zoom, or Microsoft Teams link.",
  };
}

export default function CreateMeetingModal({
  open,
  initialTab = "live",
  onClose,
  onCreated,
}: Props) {
  const { toast } = useToast();
  const [tab, setTab] = useState<CaptureTab>(initialTab);

  // Live Meeting Bot Simulation (Image 2 & 3)
  const [meetingUrl, setMeetingUrl] = useState("");
  const [showLiveTitle, setShowLiveTitle] = useState(false);
  const [liveTitle, setLiveTitle] = useState("");
  const [language, setLanguage] = useState("English (Global)");
  const [liveConfirmed, setLiveConfirmed] = useState<{
    url: string;
    platform: string;
    title: string;
  } | null>(null);

  // Local Audio Recording (MediaRecorder)
  const [recState, setRecState] = useState<"idle" | "recording" | "paused" | "stopped">("idle");
  const [recSeconds, setRecSeconds] = useState(0);
  const [recTitle, setRecTitle] = useState("");
  const [recBlob, setRecBlob] = useState<Blob | null>(null);
  const [recPreviewUrl, setRecPreviewUrl] = useState<string | null>(null);
  const [recError, setRecError] = useState<string | null>(null);
  const [includeTabAudio, setIncludeTabAudio] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const recChunksRef = useRef<BlobPart[]>([]);

  // Media Upload (MP3/WAV/M4A/WebM/MP4)
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [mediaTitle, setMediaTitle] = useState("");
  const [mediaParticipants, setMediaParticipants] = useState("Richa Kadian");
  const [dragActive, setDragActive] = useState(false);

  // Transcript Upload / Paste / Form (Mandatory)
  const [txMode, setTxMode] = useState<"paste" | "upload">("paste");
  const [title, setTitle] = useState("");
  const [platform, setPlatform] = useState("Zoom");
  const [hostName, setHostName] = useState("Richa Kadian");
  const [participants, setParticipants] = useState("Richa Kadian, Sarah Chen");
  const [tags, setTags] = useState("Product, Planning");
  const [rawTranscript, setRawTranscript] = useState("");
  const [txFile, setTxFile] = useState<File | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [statusLabel, setStatusLabel] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      queueMicrotask(() => {
        setTab(initialTab);
        setLiveConfirmed(null);
      });
    }
  }, [open, initialTab]);

  // Recording elapsed timer
  useEffect(() => {
    if (recState !== "recording") return;
    const t = setInterval(() => setRecSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [recState]);

  // Cleanup recording stream/URL on unmount or close
  const stopMediaTracks = () => {
    mediaStreamRef.current?.getTracks().forEach((tr) => tr.stop());
    mediaStreamRef.current = null;
  };

  const resetRecording = () => {
    stopMediaTracks();
    if (recPreviewUrl) URL.revokeObjectURL(recPreviewUrl);
    setRecState("idle");
    setRecSeconds(0);
    setRecBlob(null);
    setRecPreviewUrl(null);
    setRecError(null);
  };

  if (!open) return null;

  const urlCheck = validateMeetingUrl(meetingUrl);

  const handleStartLiveCapture = (e: React.FormEvent) => {
    e.preventDefault();
    if (!urlCheck.valid) return;
    setLiveConfirmed({
      url: meetingUrl.trim(),
      platform: urlCheck.platform,
      title: liveTitle.trim() || `${urlCheck.platform} Live Session`,
    });
  };

  const handleStartRecording = async () => {
    setRecError(null);
    if (typeof navigator === "undefined" || !navigator.mediaDevices || typeof MediaRecorder === "undefined") {
      setRecError("Your browser does not support MediaRecorder local audio capture.");
      return;
    }
    try {
      let stream: MediaStream;
      if (includeTabAudio && navigator.mediaDevices.getDisplayMedia) {
        const displayStream = await navigator.mediaDevices.getDisplayMedia({
          audio: true,
          video: true,
        });
        const micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const combined = new MediaStream([
          ...displayStream.getAudioTracks(),
          ...micStream.getAudioTracks(),
        ]);
        displayStream.getVideoTracks().forEach((vt) => vt.stop());
        stream = combined;
      } else {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      }

      mediaStreamRef.current = stream;
      recChunksRef.current = [];
      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          recChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = () => {
        const blob = new Blob(recChunksRef.current, { type: recorder.mimeType || "audio/webm" });
        setRecBlob(blob);
        setRecPreviewUrl(URL.createObjectURL(blob));
        setRecState("stopped");
        stopMediaTracks();
      };

      recorder.start(500);
      setRecSeconds(0);
      setRecState("recording");
    } catch (err) {
      setRecError(
        err instanceof Error
          ? `Microphone/audio permission denied or unavailable: ${err.message}`
          : "Could not access microphone."
      );
    }
  };

  const handlePauseResume = () => {
    const rec = mediaRecorderRef.current;
    if (!rec) return;
    if (recState === "recording") {
      rec.pause();
      setRecState("paused");
    } else if (recState === "paused") {
      rec.resume();
      setRecState("recording");
    }
  };

  const handleStopRecording = () => {
    mediaRecorderRef.current?.stop();
  };

  const handleSaveRecording = async () => {
    if (!recBlob || submitting) return;
    setSubmitting(true);
    setStatusLabel("Uploading recording...");
    try {
      const file = new File([recBlob], `local-recording-${Date.now()}.webm`, {
        type: recBlob.type || "audio/webm",
      });
      const fd = new FormData();
      fd.append("title", recTitle.trim() || `Local Recording (${new Date().toLocaleTimeString()})`);
      fd.append("platform", "Local Recording");
      fd.append("host_name", "Richa Kadian");
      fd.append("language", language);
      fd.append("capture_source", "local_recording");
      fd.append("duration_seconds", String(Math.max(recSeconds, 5)));
      fd.append("participants", "Richa Kadian");
      fd.append("file", file);

      setStatusLabel("Processing & transcribing...");
      const created = await api.uploadMeetingMedia(fd);
      toast(
        created.processing_error
          ? "Recording saved! Add a transcript or configure STT to transcribe."
          : "Recording saved & transcribed!"
      );
      resetRecording();
      setRecTitle("");
      onCreated(created);
      onClose();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to save recording", "error");
    } finally {
      setSubmitting(false);
      setStatusLabel(null);
    }
  };

  const handleUploadMedia = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mediaFile || submitting) return;
    if (!mediaTitle.trim()) {
      toast("Please enter a meeting title", "error");
      return;
    }
    setSubmitting(true);
    setStatusLabel("Uploading media file...");
    try {
      const fd = new FormData();
      fd.append("title", mediaTitle.trim());
      fd.append("platform", mediaFile.type.startsWith("video/") ? "Video Upload" : "Audio Upload");
      fd.append("host_name", "Richa Kadian");
      fd.append("language", language);
      fd.append("capture_source", "media_upload");
      fd.append("participants", mediaParticipants);
      fd.append("file", mediaFile);

      setStatusLabel("Processing media...");
      const created = await api.uploadMeetingMedia(fd);
      toast(
        created.processing_error
          ? "Media uploaded! Add a transcript or configure STT for notes."
          : "Media uploaded & transcribed!"
      );
      setMediaFile(null);
      setMediaTitle("");
      onCreated(created);
      onClose();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Media upload failed", "error");
    } finally {
      setSubmitting(false);
      setStatusLabel(null);
    }
  };

  const handleSubmitTranscript = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || submitting) {
      if (!title.trim()) toast("Please enter a meeting title", "error");
      return;
    }

    setSubmitting(true);
    setStatusLabel("Generating AI notes...");
    try {
      let created: MeetingDetail;
      if (txMode === "upload") {
        if (!txFile) {
          toast("Please select a .txt, .vtt, or .json transcript file", "error");
          setSubmitting(false);
          setStatusLabel(null);
          return;
        }
        const fd = new FormData();
        fd.append("title", title.trim());
        fd.append("platform", platform);
        fd.append("host_name", hostName.trim() || "Richa Kadian");
        fd.append("participants", participants);
        fd.append("tags", tags);
        fd.append("file", txFile);
        created = await api.uploadMeetingFile(fd);
      } else {
        created = await api.createMeeting({
          title: title.trim(),
          platform,
          host_name: hostName.trim() || "Richa Kadian",
          language,
          capture_source: rawTranscript.trim() ? "pasted_transcript" : "manual",
          participants: participants.split(",").map((s) => s.trim()).filter(Boolean),
          tags: tags.split(",").map((s) => s.trim()).filter(Boolean),
          raw_transcript: rawTranscript.trim() || SAMPLE_TRANSCRIPT,
        });
      }

      toast("Meeting created with structured notes & action items!");
      setTitle("");
      setRawTranscript("");
      setTxFile(null);
      onCreated(created);
      onClose();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to create meeting", "error");
    } finally {
      setSubmitting(false);
      setStatusLabel(null);
    }
  };

  // Fred Invitation Confirmation Modal View (Image 3)
  if (liveConfirmed) {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-[1px] p-4"
        onClick={onClose}
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-[400px] rounded-2xl bg-white dark:bg-[#1A1A20] border border-[#EAECF0] dark:border-[#2C2C36] shadow-2xl p-6 text-center space-y-4 relative"
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="Close confirmation modal"
            className="absolute top-4 right-4 p-1 rounded-md text-slate-400 hover:bg-slate-100 dark:hover:bg-[#262630]"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="w-14 h-14 rounded-full bg-emerald-500/15 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-8 h-8 text-emerald-500" />
          </div>

          <div className="space-y-1.5">
            <h2 className="text-lg font-semibold text-[#111827] dark:text-white">
              Fred invitation simulated
            </h2>
            <p className="text-xs text-slate-500 dark:text-zinc-400 leading-relaxed">
              No real external meeting bot has joined{" "}
              <span className="font-medium text-slate-700 dark:text-zinc-200">
                {liveConfirmed.title}
              </span>
              . External calendar/bot APIs are outside assignment scope — use{" "}
              <strong>Record Locally</strong> to capture real microphone audio.
            </p>
          </div>

          <a
            href={liveConfirmed.url}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full py-2.5 px-4 rounded-lg bg-[#23203A] hover:bg-[#2E2A4D] text-[#A78BFA] text-xs font-semibold inline-flex items-center justify-center gap-2 transition"
          >
            <Video className="w-4 h-4" />
            Join {liveConfirmed.platform}
            <ExternalLink className="w-3.5 h-3.5" />
          </a>

          <div className="flex items-start gap-2.5 text-left p-3 rounded-xl border border-[#EAECF0] dark:border-[#2C2C36] bg-[#F9FAFB] dark:bg-[#141418] text-[11px] text-slate-500 dark:text-zinc-400">
            <Info className="w-4 h-4 shrink-0 mt-0.5 text-slate-400" />
            <span>
              Fireflies needs to stay inside the meeting for at least 3 minutes to process the
              meeting transcript.
            </span>
          </div>

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                setLiveConfirmed(null);
                setTab("record");
              }}
              className="flex-1 py-2 rounded-lg bg-[#6E4AFF] hover:bg-[#5B45F8] text-white text-xs font-semibold"
            >
              Record Locally Instead
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-[#E5E7EB] dark:border-[#2C2C36] text-xs font-medium"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-[1px] p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl rounded-2xl bg-white dark:bg-[#1A1A20] border border-[#EAECF0] dark:border-[#2C2C36] shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#EAECF0] dark:border-[#2C2C36]">
          <h2 className="text-base font-semibold text-[#111827] dark:text-white">
            {tab === "live"
              ? "Add to live meeting"
              : tab === "record"
              ? "Record meeting locally"
              : tab === "media"
              ? "Upload audio or video"
              : "Import or create transcript"}
          </h2>
          <button
            type="button"
            onClick={() => {
              resetRecording();
              onClose();
            }}
            aria-label="Close capture modal"
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-[#262630]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Capture Method Switcher */}
        <div className="px-5 pt-3">
          <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#121216] text-[11px] font-medium">
            <button
              type="button"
              onClick={() => setTab("live")}
              className={`py-1.5 px-2 rounded-lg flex items-center justify-center gap-1.5 transition ${
                tab === "live"
                  ? "bg-white dark:bg-[#23203A] text-[#5B45F8] dark:text-white shadow-2xs"
                  : "text-slate-500 dark:text-zinc-400"
              }`}
            >
              <Link2 className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Live Link</span>
            </button>
            <button
              type="button"
              onClick={() => setTab("record")}
              className={`py-1.5 px-2 rounded-lg flex items-center justify-center gap-1.5 transition ${
                tab === "record"
                  ? "bg-white dark:bg-[#23203A] text-[#5B45F8] dark:text-white shadow-2xs"
                  : "text-slate-500 dark:text-zinc-400"
              }`}
            >
              <Mic className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Record</span>
            </button>
            <button
              type="button"
              onClick={() => setTab("media")}
              className={`py-1.5 px-2 rounded-lg flex items-center justify-center gap-1.5 transition ${
                tab === "media"
                  ? "bg-white dark:bg-[#23203A] text-[#5B45F8] dark:text-white shadow-2xs"
                  : "text-slate-500 dark:text-zinc-400"
              }`}
            >
              <FileAudio className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Audio/Video</span>
            </button>
            <button
              type="button"
              onClick={() => setTab("transcript")}
              className={`py-1.5 px-2 rounded-lg flex items-center justify-center gap-1.5 transition ${
                tab === "transcript"
                  ? "bg-white dark:bg-[#23203A] text-[#5B45F8] dark:text-white shadow-2xs"
                  : "text-slate-500 dark:text-zinc-400"
              }`}
            >
              <FileText className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Transcript</span>
            </button>
          </div>
        </div>

        <div className="p-5 max-h-[75vh] overflow-y-auto">
          {/* TAB 1: Add to live meeting (Image 2) */}
          {tab === "live" && (
            <form onSubmit={handleStartLiveCapture} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-zinc-300 mb-1.5">
                  Meeting link
                </label>
                <div className="relative">
                  <Link2 className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="url"
                    value={meetingUrl}
                    onChange={(e) => setMeetingUrl(e.target.value)}
                    placeholder="https://zoom.us/j/1234567890"
                    className="w-full pl-9 pr-3.5 py-2.5 rounded-lg border border-[#E5E7EB] dark:border-[#6E4AFF]/70 bg-[#F9FAFB] dark:bg-[#141418] text-sm focus:outline-none focus:ring-2 focus:ring-[#6E4AFF]"
                  />
                </div>
                {meetingUrl.trim() && !urlCheck.valid && urlCheck.reason && (
                  <p className="text-[11px] text-rose-500 mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    {urlCheck.reason}
                  </p>
                )}
              </div>

              {!showLiveTitle ? (
                <button
                  type="button"
                  onClick={() => setShowLiveTitle(true)}
                  className="text-xs font-medium text-slate-500 dark:text-zinc-400 hover:text-[#6E4AFF] inline-flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Title <span className="text-slate-400">(Optional)</span>
                </button>
              ) : (
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-zinc-300 mb-1">
                    Meeting title (Optional)
                  </label>
                  <input
                    type="text"
                    value={liveTitle}
                    onChange={(e) => setLiveTitle(e.target.value)}
                    placeholder="e.g., Competition Website Development Plan"
                    className="w-full px-3.5 py-2 rounded-lg border border-[#E5E7EB] dark:border-[#2C2C36] bg-[#F9FAFB] dark:bg-[#141418] text-sm focus:outline-none focus:ring-2 focus:ring-[#6E4AFF]"
                  />
                </div>
              )}

              <div className="flex items-center justify-between pt-2">
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  aria-label="Meeting language"
                  className="px-2.5 py-1.5 rounded-lg border border-[#E5E7EB] dark:border-[#2C2C36] bg-white dark:bg-[#141418] text-xs font-medium"
                >
                  {LANGUAGES.map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </select>

                <button
                  type="submit"
                  disabled={!urlCheck.valid}
                  className="px-4 py-2 rounded-lg bg-[#6E4AFF] hover:bg-[#5B45F8] text-white text-xs font-semibold disabled:opacity-45 disabled:cursor-not-allowed transition"
                >
                  Start capture
                </button>
              </div>
            </form>
          )}

          {/* TAB 2: Real Local Audio Recording (MediaRecorder) */}
          {tab === "record" && (
            <div className="space-y-4">
              <div className="p-3 rounded-xl border border-[#EAECF0] dark:border-[#2C2C36] bg-[#F9FAFB] dark:bg-[#141418] text-[11px] text-slate-500 dark:text-zinc-400">
                Captures your selected microphone input (and optional browser tab audio where
                supported). Does not automatically capture remote Google Meet participants without
                tab-audio sharing.
              </div>

              {recError && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-600 dark:text-rose-300 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{recError}</span>
                </div>
              )}

              <div className="rounded-xl border border-[#EAECF0] dark:border-[#2C2C36] p-5 text-center space-y-4">
                <div className="text-3xl font-mono font-bold tracking-wider">
                  {formatTimestamp(recSeconds)}
                </div>

                <div className="flex items-center justify-center gap-2 text-xs">
                  {recState === "recording" && (
                    <span className="inline-flex items-center gap-1.5 text-rose-500 font-semibold">
                      <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
                      Recording active
                    </span>
                  )}
                  {recState === "paused" && (
                    <span className="text-amber-500 font-semibold">Recording paused</span>
                  )}
                  {recState === "stopped" && (
                    <span className="text-emerald-500 font-semibold">Recording ready to preview</span>
                  )}
                  {recState === "idle" && (
                    <span className="text-slate-400">Click Start Recording to begin</span>
                  )}
                </div>

                {recState === "idle" && (
                  <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-zinc-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includeTabAudio}
                      onChange={(e) => setIncludeTabAudio(e.target.checked)}
                    />
                    Also capture browser tab audio (optional)
                  </label>
                )}

                <div className="flex items-center justify-center gap-2.5">
                  {recState === "idle" && (
                    <button
                      type="button"
                      onClick={handleStartRecording}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#6E4AFF] hover:bg-[#5B45F8] text-white text-xs font-semibold"
                    >
                      <Mic className="w-4 h-4" />
                      Start Recording
                    </button>
                  )}

                  {(recState === "recording" || recState === "paused") && (
                    <>
                      <button
                        type="button"
                        onClick={handlePauseResume}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E5E7EB] dark:border-[#2C2C36] text-xs font-semibold"
                      >
                        {recState === "recording" ? (
                          <>
                            <Pause className="w-3.5 h-3.5" /> Pause
                          </>
                        ) : (
                          <>
                            <Play className="w-3.5 h-3.5" /> Resume
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={handleStopRecording}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold"
                      >
                        <Square className="w-3.5 h-3.5" /> Stop Recording
                      </button>
                    </>
                  )}
                </div>

                {recState === "stopped" && recPreviewUrl && (
                  <div className="space-y-3 pt-2 text-left">
                    <audio controls src={recPreviewUrl} className="w-full h-9" />
                    <input
                      type="text"
                      value={recTitle}
                      onChange={(e) => setRecTitle(e.target.value)}
                      placeholder="Meeting title (e.g., Planning Session)"
                      className="w-full px-3.5 py-2 rounded-lg border border-[#E5E7EB] dark:border-[#2C2C36] bg-[#F9FAFB] dark:bg-[#141418] text-xs"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={resetRecording}
                        className="px-3.5 py-2 rounded-lg border border-[#E5E7EB] dark:border-[#2C2C36] text-xs font-medium"
                      >
                        Cancel Recording
                      </button>
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={handleSaveRecording}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#6E4AFF] hover:bg-[#5B45F8] text-white text-xs font-semibold disabled:opacity-60"
                      >
                        {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                        {statusLabel || "Save Meeting"}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: Audio / Video File Upload */}
          {tab === "media" && (
            <form onSubmit={handleUploadMedia} className="space-y-4">
              <div>
                <label className="block text-xs font-medium mb-1">Meeting Title *</label>
                <input
                  type="text"
                  value={mediaTitle}
                  onChange={(e) => setMediaTitle(e.target.value)}
                  placeholder="e.g., Product Sync Recording"
                  className="w-full px-3.5 py-2 rounded-lg border border-[#E5E7EB] dark:border-[#2C2C36] bg-[#F9FAFB] dark:bg-[#141418] text-sm"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Participants</label>
                  <input
                    type="text"
                    value={mediaParticipants}
                    onChange={(e) => setMediaParticipants(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#E5E7EB] dark:border-[#2C2C36] bg-[#F9FAFB] dark:bg-[#141418] text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Language</label>
                  <select
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#E5E7EB] dark:border-[#2C2C36] bg-[#F9FAFB] dark:bg-[#141418] text-xs"
                  >
                    {LANGUAGES.map((l) => (
                      <option key={l} value={l}>
                        {l}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <label
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragActive(false);
                  const dropped = e.dataTransfer.files?.[0];
                  if (dropped) setMediaFile(dropped);
                }}
                className={`flex flex-col items-center justify-center border-2 border-dashed rounded-xl p-6 cursor-pointer transition ${
                  dragActive
                    ? "border-[#6E4AFF] bg-[#F1EFFD]/40 dark:bg-[#23203A]/40"
                    : "border-slate-300 dark:border-[#2C2C36] hover:border-[#6E4AFF]"
                }`}
              >
                <FileAudio className="w-6 h-6 text-[#6E4AFF] mb-2" />
                <span className="text-xs font-medium text-center">
                  {mediaFile
                    ? `${mediaFile.name} (${(mediaFile.size / (1024 * 1024)).toFixed(2)} MB)`
                    : "Drag & drop or click to choose MP3, WAV, M4A, WebM, or MP4 (max 50 MB)"}
                </span>
                <input
                  type="file"
                  accept=".mp3,.wav,.m4a,.webm,.mp4,.ogg"
                  className="hidden"
                  onChange={(e) => setMediaFile(e.target.files?.[0] || null)}
                />
              </label>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#EAECF0] dark:border-[#2C2C36]">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg text-xs font-medium text-slate-500"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!mediaFile || submitting}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#6E4AFF] hover:bg-[#5B45F8] text-white text-xs font-semibold disabled:opacity-50"
                >
                  {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {statusLabel || "Upload & Process"}
                </button>
              </div>
            </form>
          )}

          {/* TAB 4: Transcript Upload / Paste / Form (Mandatory) */}
          {tab === "transcript" && (
            <form onSubmit={handleSubmitTranscript} className="space-y-4">
              <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100 dark:bg-[#121216]">
                <button
                  type="button"
                  onClick={() => setTxMode("paste")}
                  className={`flex items-center justify-center gap-2 py-1.5 rounded-lg text-xs font-medium transition ${
                    txMode === "paste"
                      ? "bg-white dark:bg-[#23203A] text-[#5B45F8] dark:text-white shadow-2xs"
                      : "text-slate-500 dark:text-zinc-400"
                  }`}
                >
                  <FileText className="w-3.5 h-3.5" />
                  Paste / Form
                </button>
                <button
                  type="button"
                  onClick={() => setTxMode("upload")}
                  className={`flex items-center justify-center gap-2 py-1.5 rounded-lg text-xs font-medium transition ${
                    txMode === "upload"
                      ? "bg-white dark:bg-[#23203A] text-[#5B45F8] dark:text-white shadow-2xs"
                      : "text-slate-500 dark:text-zinc-400"
                  }`}
                >
                  <Upload className="w-3.5 h-3.5" />
                  Upload (.txt / .vtt / .json)
                </button>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">Meeting Title *</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Weekly Product Sync"
                  className="w-full px-3.5 py-2 rounded-lg border border-[#E5E7EB] dark:border-[#2C2C36] bg-[#F9FAFB] dark:bg-[#141418] text-sm focus:outline-none focus:ring-2 focus:ring-[#6E4AFF]"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Platform</label>
                  <select
                    value={platform}
                    onChange={(e) => setPlatform(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#E5E7EB] dark:border-[#2C2C36] bg-[#F9FAFB] dark:bg-[#141418] text-xs"
                  >
                    <option value="Zoom">Zoom</option>
                    <option value="Google Meet">Google Meet</option>
                    <option value="Microsoft Teams">Microsoft Teams</option>
                    <option value="Uploaded">Uploaded Transcript</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Host Name</label>
                  <input
                    type="text"
                    value={hostName}
                    onChange={(e) => setHostName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#E5E7EB] dark:border-[#2C2C36] bg-[#F9FAFB] dark:bg-[#141418] text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">
                    Participants (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={participants}
                    onChange={(e) => setParticipants(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#E5E7EB] dark:border-[#2C2C36] bg-[#F9FAFB] dark:bg-[#141418] text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Tags / Channels</label>
                  <input
                    type="text"
                    value={tags}
                    onChange={(e) => setTags(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#E5E7EB] dark:border-[#2C2C36] bg-[#F9FAFB] dark:bg-[#141418] text-xs"
                  />
                </div>
              </div>

              {txMode === "upload" ? (
                <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 dark:border-[#2C2C36] rounded-xl p-5 cursor-pointer hover:border-[#6E4AFF]">
                  <Upload className="w-5 h-5 text-[#6E4AFF] mb-1.5" />
                  <span className="text-xs font-medium">
                    {txFile ? txFile.name : "Click to choose .txt, .vtt, or .json transcript"}
                  </span>
                  <input
                    type="file"
                    accept=".txt,.vtt,.json"
                    className="hidden"
                    onChange={(e) => setTxFile(e.target.files?.[0] || null)}
                  />
                </label>
              ) : (
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-medium">
                      Transcript Text (uses sample if blank)
                    </label>
                    <button
                      type="button"
                      onClick={() => setRawTranscript(SAMPLE_TRANSCRIPT)}
                      className="text-xs text-[#6E4AFF] hover:underline"
                    >
                      Insert sample
                    </button>
                  </div>
                  <textarea
                    rows={4}
                    value={rawTranscript}
                    onChange={(e) => setRawTranscript(e.target.value)}
                    placeholder="[00:00] Richa Kadian: Welcome everyone!&#10;[00:15] Sarah Chen: Let's review our Q4 goals..."
                    className="w-full px-3 py-2 rounded-lg border border-[#E5E7EB] dark:border-[#2C2C36] bg-[#F9FAFB] dark:bg-[#141418] text-xs font-mono"
                  />
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-[#EAECF0] dark:border-[#2C2C36]">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg text-xs font-medium text-slate-500"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#6E4AFF] hover:bg-[#5B45F8] text-white text-xs font-semibold disabled:opacity-60"
                >
                  {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {statusLabel || "Create Meeting"}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
