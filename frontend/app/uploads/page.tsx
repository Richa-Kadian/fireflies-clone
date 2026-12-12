"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronRight, Inbox, Loader2, Upload, X } from "lucide-react";
import AppShell from "@/components/AppShell";
import { useToast } from "@/components/ToastContext";
import { api } from "@/lib/api";
import { formatDuration, formatMeetingDate } from "@/lib/format";
import type { MeetingListItem } from "@/lib/types";

export default function UploadsPage() {
  const router = useRouter();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [bannerVisible, setBannerVisible] = useState(true);
  const [dragActive, setDragActive] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [recentUploads, setRecentUploads] = useState<MeetingListItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .listMeetings({ sort: "newest" })
      .then((list) => {
        setRecentUploads(
          list.filter(
            (m) =>
              m.capture_source === "upload" ||
              m.capture_source === "media_upload" ||
              m.capture_source === "local_recording" ||
              Boolean(m.media_path)
          )
        );
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleFileSelected = async (file: File | null) => {
    if (!file || uploading) return;
    const ext = file.name.split(".").pop()?.toLowerCase() || "";
    setUploading(true);
    try {
      if (["txt", "vtt", "json"].includes(ext)) {
        const fd = new FormData();
        fd.append("title", file.name.replace(/\.[^.]+$/, "") || "Uploaded Transcript");
        fd.append("file", file);
        const created = await api.uploadMeetingFile(fd);
        toast(`Uploaded "${created.title}"`);
        router.push(`/meetings/${created.id}`);
        return;
      }

      if (["mp3", "m4a", "wav", "mp4", "mov", "webm", "ogg"].includes(ext)) {
        const fd = new FormData();
        fd.append("title", file.name.replace(/\.[^.]+$/, "") || "Uploaded Recording");
        fd.append("platform", "Uploaded Media");
        fd.append("file", file);
        const created = await api.uploadMeetingMedia(fd);
        toast(`Uploaded "${created.title}"`);
        router.push(`/meetings/${created.id}`);
        return;
      }

      toast("Unsupported file format. Choose MP3, M4A, WAV, MP4, MOV, TXT, VTT, or JSON.", "error");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Upload failed", "error");
    } finally {
      setUploading(false);
    }
  };

  return (
    <AppShell pageTitle="Uploads">
      <div className="flex-1 overflow-y-auto bg-[var(--bg-canvas)]">
        <div className="max-w-2xl mx-auto px-4 py-5 md:py-8 space-y-6">
          {/* Amber Moving Notice Banner (matching Image 5) */}
          {bannerVisible && (
            <div className="max-w-md mx-auto rounded-xl border border-amber-500/30 bg-amber-950/35 dark:bg-amber-950/45 text-amber-900 dark:text-amber-100 px-4 py-3 flex items-start justify-between gap-3 text-xs">
              <p className="leading-relaxed">
                <strong className="font-semibold">Uploads are moving</strong> — you&apos;ll find
                them on the Meetings page soon.
              </p>
              <button
                type="button"
                onClick={() => setBannerVisible(false)}
                aria-label="Dismiss notice"
                className="p-0.5 text-amber-500 hover:text-amber-300 shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Dashed Purple Dropzone (matching Image 5) */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragActive(false);
              handleFileSelected(e.dataTransfer.files?.[0] || null);
            }}
            className={`rounded-2xl border-2 border-dashed p-8 md:p-12 text-center space-y-4 transition ${
              dragActive
                ? "border-[#6E4AFF] bg-[#F1EFFD]/50 dark:bg-[#23203A]/40"
                : "border-[#6E4AFF]/35 bg-[var(--bg-surface)]"
            }`}
          >
            <div className="w-10 h-10 rounded-xl bg-[#F1EFFD] dark:bg-[#23203A] text-[#6E4AFF] flex items-center justify-center mx-auto">
              {uploading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <Upload className="w-5 h-5" />
              )}
            </div>

            <div className="space-y-1.5">
              <h1 className="text-base font-semibold text-[var(--text-primary)]">
                Upload a file to generate a transcript
              </h1>
              <p className="text-xs text-[var(--text-muted)] max-w-sm mx-auto leading-relaxed">
                Browse or drag and drop <strong className="text-[var(--text-primary)]">MP3, M4A, WAV, MP4, MOV</strong> and more
                (also supports <strong className="text-[var(--text-primary)]">TXT, VTT, JSON</strong> transcripts).
                <br />
                (Max media size: 50 MB, transcript size: 5 MB)
              </p>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept=".mp3,.m4a,.wav,.mp4,.mov,.webm,.ogg,.txt,.vtt,.json"
              className="hidden"
              onChange={(e) => handleFileSelected(e.target.files?.[0] || null)}
            />

            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-[#6E4AFF] hover:bg-[#5B45F8] disabled:opacity-50 text-white text-xs font-semibold shadow-sm transition"
            >
              {uploading ? "Uploading..." : "Browse Files"}
            </button>
          </div>

          {/* Recent Uploads */}
          <div className="space-y-3">
            {loading ? (
              <div className="h-20 rounded-xl bg-[var(--bg-surface)] border border-[var(--border)] animate-pulse" />
            ) : recentUploads.length === 0 ? (
              <div className="py-8 text-center space-y-2">
                <Inbox className="w-8 h-8 text-[var(--text-muted)] mx-auto opacity-60" />
                <p className="text-sm font-semibold text-[var(--text-primary)]">
                  You have no recent uploads
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Recent Uploads ({recentUploads.length})
                </h2>
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-surface)] divide-y divide-[var(--border)] overflow-hidden">
                  {recentUploads.map((m) => (
                    <Link
                      key={m.id}
                      href={`/meetings/${m.id}`}
                      className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-[var(--bg-muted)]/60 transition"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[var(--text-primary)] truncate">
                          {m.title}
                        </p>
                        <p className="text-xs text-[var(--text-muted)] mt-0.5">
                          {formatMeetingDate(m.date)} · {formatDuration(m.duration_seconds)}
                          {m.media_filename ? ` · ${m.media_filename}` : ""}
                        </p>
                      </div>
                      <ChevronRight className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
