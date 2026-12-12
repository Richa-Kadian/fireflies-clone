"use client";

import React, { useEffect } from "react";
import { Calendar, FileText, Mic, Upload, Video, X } from "lucide-react";
import type { CaptureTab } from "./CreateMeetingModal";

interface CaptureSheetProps {
  open: boolean;
  onClose: () => void;
  onSelectCaptureTab: (tab: CaptureTab) => void;
  onScheduleMeeting: () => void;
}

export default function CaptureSheet({
  open,
  onClose,
  onSelectCaptureTab,
  onScheduleMeeting,
}: CaptureSheetProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/50 backdrop-blur-[1px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Capture"
    >
      <div
        className="w-full md:max-w-md bg-[var(--bg-surface)] border border-[var(--border)] rounded-t-3xl md:rounded-2xl shadow-2xl px-5 pt-3 pb-6 animate-in slide-in-from-bottom-4 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drag handle */}
        <div className="flex justify-center mb-3 md:hidden">
          <div className="w-10 h-1 rounded-full bg-[var(--border)]" />
        </div>

        <div className="relative flex items-center justify-center mb-4">
          <h2 className="text-[17px] font-semibold text-[var(--text-primary)]">Capture</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close capture sheet"
            className="absolute right-0 p-1.5 rounded-full text-[var(--text-muted)] hover:bg-[var(--bg-muted)] hover:text-[var(--text-primary)] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-2.5">
          {/* 1. Record audio */}
          <button
            type="button"
            onClick={() => onSelectCaptureTab("record")}
            className="w-full flex items-center gap-3.5 p-3 rounded-2xl border border-[var(--border)] bg-[var(--bg-subtle)]/50 hover:bg-[var(--bg-muted)] transition-colors text-left"
          >
            <div className="w-11 h-11 rounded-xl bg-[#A78BFA]/20 border border-[#7C3AED]/20 flex items-center justify-center shrink-0">
              <Mic className="w-5 h-5 text-[#7C3AED]" />
            </div>
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <span className="text-[15px] font-medium text-[var(--text-primary)]">
                Record audio
              </span>
              <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-[#7C3AED]/10 text-[#7C3AED]">
                Local Mic
              </span>
            </div>
          </button>

          {/* 2. Add to live meeting */}
          <button
            type="button"
            onClick={() => onSelectCaptureTab("live")}
            className="w-full flex items-center gap-3.5 p-3 rounded-2xl border border-[var(--border)] bg-[var(--bg-subtle)]/50 hover:bg-[var(--bg-muted)] transition-colors text-left"
          >
            <div className="w-11 h-11 rounded-xl bg-[#F472B6]/20 border border-[#EC4899]/20 flex items-center justify-center shrink-0">
              <Video className="w-5 h-5 text-[#EC4899]" />
            </div>
            <div className="min-w-0 flex-1">
              <span className="text-[15px] font-medium text-[var(--text-primary)]">
                Add to live meeting
              </span>
            </div>
          </button>

          {/* 3. Upload Audio or Video */}
          <button
            type="button"
            onClick={() => onSelectCaptureTab("media")}
            className="w-full flex items-center gap-3.5 p-3 rounded-2xl border border-[var(--border)] bg-[var(--bg-subtle)]/50 hover:bg-[var(--bg-muted)] transition-colors text-left"
          >
            <div className="w-11 h-11 rounded-xl bg-[#FB923C]/20 border border-[#F97316]/20 flex items-center justify-center shrink-0">
              <Upload className="w-5 h-5 text-[#F97316]" />
            </div>
            <div className="min-w-0 flex-1">
              <span className="text-[15px] font-medium text-[var(--text-primary)]">
                Upload Audio or Video
              </span>
            </div>
          </button>

          {/* 4. Schedule meeting */}
          <button
            type="button"
            onClick={onScheduleMeeting}
            className="w-full flex items-center gap-3.5 p-3 rounded-2xl border border-[var(--border)] bg-[var(--bg-subtle)]/50 hover:bg-[var(--bg-muted)] transition-colors text-left"
          >
            <div className="w-11 h-11 rounded-xl bg-[#22D3EE]/20 border border-[#06B6D4]/20 flex items-center justify-center shrink-0">
              <Calendar className="w-5 h-5 text-[#06B6D4]" />
            </div>
            <div className="min-w-0 flex-1">
              <span className="text-[15px] font-medium text-[var(--text-primary)]">
                Schedule meeting
              </span>
            </div>
          </button>

          {/* Mandatory Transcript Upload / Paste / Manual entry */}
          <button
            type="button"
            onClick={() => onSelectCaptureTab("transcript")}
            className="w-full flex items-center gap-3.5 p-2.5 rounded-xl border border-dashed border-[var(--border)] hover:bg-[var(--bg-muted)] transition-colors text-left"
          >
            <div className="w-9 h-9 rounded-lg bg-[var(--bg-muted)] flex items-center justify-center shrink-0">
              <FileText className="w-4 h-4 text-[var(--text-secondary)]" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[13px] font-medium text-[var(--text-primary)]">
                Upload or Paste Transcript
              </div>
              <div className="text-[11px] text-[var(--text-muted)]">
                TXT, VTT, JSON or manual transcript entry
              </div>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}
