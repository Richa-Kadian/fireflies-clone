"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Disc,
  Hash,
  LogOut,
  Mic,
  Moon,
  PlaySquare,
  Send,
  Settings,
  Sun,
  Upload,
  X,
  Zap,
} from "lucide-react";
import AppShell from "@/components/AppShell";
import CreateMeetingModal from "@/components/CreateMeetingModal";
import { useTheme } from "@/components/ThemeContext";
import { useToast } from "@/components/ToastContext";
import { api } from "@/lib/api";
import { formatDuration, formatMeetingDate } from "@/lib/format";
import type { MeetingListItem } from "@/lib/types";

type ProfileDrawerKind = "status" | "uploads" | "recordings" | "topics" | null;

function ProfileContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { dark, toggleDark } = useTheme();
  const { toast } = useToast();

  const from = searchParams.get("from");
  const backHref = from && from.startsWith("/") ? from : "/";

  const [meetings, setMeetings] = useState<MeetingListItem[]>([]);
  const [recordOpen, setRecordOpen] = useState(false);
  const [drawer, setDrawer] = useState<ProfileDrawerKind>(null);

  useEffect(() => {
    api
      .listMeetings({ sort: "newest" })
      .then(setMeetings)
      .catch(() => {});
  }, []);

  const totalMinutes = Math.round(
    meetings.reduce((acc, m) => acc + (m.duration_seconds || 0), 0) / 60
  );

  const uploadedMeetings = meetings.filter(
    (m) => m.capture_source === "upload" || m.capture_source === "media_upload"
  );
  const localRecordings = meetings.filter(
    (m) => m.capture_source === "local_recording" || Boolean(m.media_path)
  );
  const tagCounts = new Map<string, number>();
  for (const m of meetings) {
    for (const t of m.tags) {
      tagCounts.set(t.name, (tagCounts.get(t.name) || 0) + 1);
    }
  }

  return (
    <AppShell pageTitle="Profile" hideMobileHeader hideMobileNav>
      <div className="flex-1 overflow-y-auto bg-[var(--bg-canvas)]">
        <div className="max-w-lg mx-auto px-4 py-4 space-y-5">
          {/* Header with Back Arrow */}
          <div className="flex items-center gap-3">
            <Link
              href={backHref}
              aria-label="Go back"
              className="p-2 -ml-2 rounded-xl text-[var(--text-primary)] hover:bg-[var(--bg-muted)] transition"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <h1 className="text-lg font-semibold text-[var(--text-primary)]">Profile</h1>
          </div>

          {/* Demo User Card */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-12 h-12 rounded-xl bg-[#EC4899] text-white font-bold text-xl flex items-center justify-center shrink-0">
                R
              </div>
              <div className="min-w-0">
                <p className="text-base font-bold text-[var(--text-primary)] truncate">
                  Richa Kadian
                </p>
                <p className="text-xs text-[var(--text-muted)] truncate">richa@acme.io</p>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-md bg-[var(--bg-muted)] text-[11px] font-semibold tracking-wide text-[var(--text-secondary)] shrink-0">
              DEMO
            </span>
          </div>

          {/* 2-Column Credits & Storage Card */}
          <div className="grid grid-cols-2 divide-x divide-[var(--border)] rounded-2xl border border-[var(--border)] bg-[var(--bg-surface)] p-4">
            <div className="pr-3 space-y-1">
              <p className="text-xs font-semibold text-[var(--text-primary)]">Meeting credits</p>
              <p className="text-xs text-[var(--text-muted)]">Demo · Local workspace</p>
            </div>
            <div className="pl-4 space-y-1">
              <p className="text-xs font-semibold text-[var(--text-primary)]">Storage</p>
              <p className="text-xs text-[var(--text-muted)]">
                {totalMinutes} of 400 minutes used
              </p>
            </div>
          </div>

          {/* Record Voice Notes Card */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-surface)] p-3.5 flex items-center justify-between gap-3 relative">
            <span className="absolute -top-2.5 right-16 px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-600 dark:text-cyan-400 text-[10px] font-bold">
              LOCAL MIC
            </span>
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 flex items-center justify-center shrink-0">
                <Mic className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[var(--text-primary)]">
                  Record Voice Notes
                </p>
                <p className="text-xs text-[var(--text-muted)] truncate">
                  Capture audio directly in your browser
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setRecordOpen(true)}
              className="px-4 py-2 rounded-xl bg-[#6E4AFF] hover:bg-[#5B45F8] text-white text-xs font-semibold shrink-0 transition"
            >
              Record
            </button>
          </div>

          {/* Profile Navigation List */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-surface)] divide-y divide-[var(--border)] overflow-hidden">
            <button
              type="button"
              onClick={() => setDrawer("status")}
              className="w-full flex items-center gap-3.5 px-4 py-3.5 hover:bg-[var(--bg-muted)] transition text-left"
            >
              <Zap className="w-4 h-4 text-[var(--text-secondary)]" />
              <span className="text-sm font-medium text-[var(--text-primary)] flex-1">
                Meeting Status
              </span>
              <span className="text-xs text-[var(--text-muted)]">{meetings.length}</span>
            </button>

            <button
              type="button"
              onClick={() => setDrawer("uploads")}
              className="w-full flex items-center gap-3.5 px-4 py-3.5 hover:bg-[var(--bg-muted)] transition text-left"
            >
              <Upload className="w-4 h-4 text-[var(--text-secondary)]" />
              <span className="text-sm font-medium text-[var(--text-primary)] flex-1">
                Uploads
              </span>
              <span className="text-xs text-[var(--text-muted)]">{uploadedMeetings.length}</span>
            </button>

            <Link
              href="/"
              className="w-full flex items-center gap-3.5 px-4 py-3.5 hover:bg-[var(--bg-muted)] transition text-left"
            >
              <PlaySquare className="w-4 h-4 text-[var(--text-secondary)]" />
              <span className="text-sm font-medium text-[var(--text-primary)] flex-1">
                Library
              </span>
              <span className="text-xs text-[var(--text-muted)]">{meetings.length}</span>
            </Link>

            <button
              type="button"
              onClick={() => setDrawer("recordings")}
              className="w-full flex items-center gap-3.5 px-4 py-3.5 hover:bg-[var(--bg-muted)] transition text-left"
            >
              <Disc className="w-4 h-4 text-[var(--text-secondary)]" />
              <span className="text-sm font-medium text-[var(--text-primary)] flex-1">
                Local Recordings
              </span>
              <span className="text-xs text-[var(--text-muted)]">{localRecordings.length}</span>
            </button>

            <button
              type="button"
              onClick={() => setDrawer("topics")}
              className="w-full flex items-center gap-3.5 px-4 py-3.5 hover:bg-[var(--bg-muted)] transition text-left"
            >
              <Hash className="w-4 h-4 text-[var(--text-secondary)]" />
              <span className="text-sm font-medium text-[var(--text-primary)] flex-1">
                Topic Tracker
              </span>
              <span className="text-xs text-[var(--text-muted)]">{tagCounts.size}</span>
            </button>

            <Link
              href="/settings"
              className="w-full flex items-center gap-3.5 px-4 py-3.5 hover:bg-[var(--bg-muted)] transition text-left"
            >
              <Settings className="w-4 h-4 text-[var(--text-secondary)]" />
              <span className="text-sm font-medium text-[var(--text-primary)] flex-1">
                Settings
              </span>
            </Link>

            <button
              type="button"
              onClick={toggleDark}
              className="w-full flex items-center gap-3.5 px-4 py-3.5 hover:bg-[var(--bg-muted)] transition text-left"
            >
              {dark ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-[var(--text-secondary)]" />
              )}
              <span className="text-sm font-medium text-[var(--text-primary)] flex-1 flex items-center gap-2">
                <span>Theme</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#F1EFFD] dark:bg-[#252038] text-[#5B45F8] dark:text-[#9F8CFF] font-semibold">
                  BETA
                </span>
              </span>
              <span className="text-xs text-[var(--text-muted)]">{dark ? "Dark" : "Light"}</span>
            </button>

            <button
              type="button"
              onClick={() =>
                toast("Refer & earn credits is an educational demo placeholder.", "info")
              }
              className="w-full flex items-center gap-3.5 px-4 py-3.5 hover:bg-[var(--bg-muted)] transition text-left"
            >
              <Send className="w-4 h-4 text-[var(--text-secondary)]" />
              <span className="text-sm font-medium text-[var(--text-primary)]">
                Refer and earn credits
              </span>
              <span className="px-2 py-0.5 rounded-full bg-[#6E4AFF] text-white text-[10px] font-semibold">
                Demo
              </span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              sessionStorage.setItem("ff_demo_signed_out", "1");
              router.push("/");
            }}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-xl border border-rose-200 dark:border-rose-900/50 text-rose-600 dark:text-rose-400 text-sm font-medium hover:bg-rose-50 dark:hover:bg-rose-950/30 transition"
          >
            <LogOut className="w-4 h-4" />
            Sign Out (Demo Session)
          </button>
        </div>
      </div>

      <CreateMeetingModal
        open={recordOpen}
        initialTab="record"
        onClose={() => setRecordOpen(false)}
        onCreated={(m) => router.push(`/meetings/${m.id}?from=profile`)}
      />

      {drawer && (
        <div
          className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/50"
          onClick={() => setDrawer(null)}
        >
          <div
            className="w-full md:max-w-md max-h-[80vh] flex flex-col bg-[var(--bg-surface)] border border-[var(--border)] rounded-t-3xl md:rounded-2xl shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-[var(--border)] flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                {drawer === "status" && "Meeting Status"}
                {drawer === "uploads" && "Uploaded Transcripts & Media"}
                {drawer === "recordings" && "Local Recordings"}
                {drawer === "topics" && "Topic Tracker"}
              </h2>
              <button
                type="button"
                onClick={() => setDrawer(null)}
                className="p-1 rounded-lg text-[var(--text-muted)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-2 text-xs">
              {drawer === "topics" ? (
                tagCounts.size === 0 ? (
                  <p className="text-center text-[var(--text-muted)] py-6">No topics tracked yet.</p>
                ) : (
                  Array.from(tagCounts.entries()).map(([tag, count]) => (
                    <div
                      key={tag}
                      className="flex items-center justify-between p-2.5 rounded-xl border border-[var(--border)]"
                    >
                      <span className="font-medium text-[var(--text-primary)]">#{tag}</span>
                      <span className="text-[var(--text-muted)]">
                        {count} meeting{count === 1 ? "" : "s"}
                      </span>
                    </div>
                  ))
                )
              ) : (
                (drawer === "status"
                  ? meetings
                  : drawer === "uploads"
                    ? uploadedMeetings
                    : localRecordings
                ).map((m) => (
                  <Link
                    key={m.id}
                    href={`/meetings/${m.id}?from=profile`}
                    onClick={() => setDrawer(null)}
                    className="block p-3 rounded-xl border border-[var(--border)] hover:border-[#6E4AFF] transition"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[var(--text-primary)] truncate">
                        {m.title}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-[10px] font-semibold capitalize shrink-0">
                        {m.processing_status || "completed"}
                      </span>
                    </div>
                    <p className="text-[11px] text-[var(--text-muted)] mt-1">
                      {formatMeetingDate(m.date)} · {formatDuration(m.duration_seconds)}
                    </p>
                  </Link>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}

export default function ProfilePage() {
  return (
    <Suspense fallback={<div className="p-6 text-xs text-slate-400">Loading profile...</div>}>
      <ProfileContent />
    </Suspense>
  );
}
