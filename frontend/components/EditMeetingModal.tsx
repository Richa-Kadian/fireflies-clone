"use client";

import React, { useState } from "react";
import { Loader2, Pencil, X } from "lucide-react";
import { api } from "@/lib/api";
import type { MeetingDetail } from "@/lib/types";
import { useToast } from "./ToastContext";

interface Props {
  open: boolean;
  meeting: MeetingDetail;
  onClose: () => void;
  onUpdated: (meeting: MeetingDetail) => void;
}

function EditMeetingForm({
  meeting,
  onClose,
  onUpdated,
}: {
  meeting: MeetingDetail;
  onClose: () => void;
  onUpdated: (meeting: MeetingDetail) => void;
}) {
  const { toast } = useToast();
  const [title, setTitle] = useState(meeting.title);
  const [platform, setPlatform] = useState(meeting.platform);
  const [participants, setParticipants] = useState(
    meeting.participants.map((p) => p.name).join(", ")
  );
  const [tags, setTags] = useState(
    meeting.tags
      .filter((t) => t.kind === "tag" || t.kind === "channel")
      .map((t) => t.name)
      .join(", ")
  );
  const [summaryOverview, setSummaryOverview] = useState(meeting.summary_overview || "");
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      const updated = await api.updateMeeting(meeting.id, {
        title: title.trim(),
        platform,
        participants: participants.split(",").map((s) => s.trim()).filter(Boolean),
        tags: tags.split(",").map((s) => s.trim()).filter(Boolean),
        summary_overview: summaryOverview.trim(),
      });
      toast("Meeting details updated");
      onUpdated(updated);
      onClose();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to update meeting", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
      <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Pencil className="w-4 h-4 text-[#5B45F8]" />
            <h2 className="text-base font-semibold">Edit Meeting Metadata</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Meeting Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-[#5B45F8]"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Platform
            </label>
            <select
              value={platform}
              onChange={(e) => setPlatform(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-[#5B45F8]"
            >
              <option value="Zoom">Zoom</option>
              <option value="Google Meet">Google Meet</option>
              <option value="Microsoft Teams">Microsoft Teams</option>
              <option value="Uploaded">Uploaded</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Participants (comma-separated)
            </label>
            <input
              type="text"
              value={participants}
              onChange={(e) => setParticipants(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-[#5B45F8]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Tags (comma-separated)
            </label>
            <input
              type="text"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-[#5B45F8]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              AI Summary Overview
            </label>
            <textarea
              rows={4}
              value={summaryOverview}
              onChange={(e) => setSummaryOverview(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-[#5B45F8]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold bg-[#5B45F8] hover:bg-[#4B36E0] text-white disabled:opacity-60"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function EditMeetingModal({ open, meeting, onClose, onUpdated }: Props) {
  if (!open) return null;
  return (
    <EditMeetingForm
      key={`${meeting.id}-${meeting.updated_at}`}
      meeting={meeting}
      onClose={onClose}
      onUpdated={onUpdated}
    />
  );
}
