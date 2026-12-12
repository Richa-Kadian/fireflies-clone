"use client";

import React, { useEffect, useState } from "react";
import { Star, X } from "lucide-react";
import { api } from "@/lib/api";
import { useToast } from "./ToastContext";

interface FeedbackModalProps {
  open: boolean;
  onClose: () => void;
}

export default function FeedbackModal({ open, onClose }: FeedbackModalProps) {
  const { toast } = useToast();
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const activeStars = hoverRating || rating;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (rating < 1 || submitting) return;
    setSubmitting(true);
    try {
      await api.submitFeedback({
        rating,
        comment: comment.trim() || undefined,
      });
      toast("Thanks for your feedback! Saved locally in demo SQLite.");
      setRating(0);
      setHoverRating(0);
      setComment("");
      onClose();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to submit feedback", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-[1px] p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="feedback-modal-title"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[400px] rounded-xl bg-white dark:bg-[#1A1A20] border border-[#EAECF0] dark:border-[#2C2C36] shadow-2xl p-5 text-[#111827] dark:text-zinc-100"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="feedback-modal-title" className="text-base font-semibold tracking-tight">
              Love the new Home?
            </h2>
            <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1 leading-relaxed">
              Your feedback matters! Help us make Fireflies even better for you.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close feedback modal"
            className="p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200 hover:bg-slate-100 dark:hover:bg-[#262630] transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          {/* Star Rating */}
          <div>
            <label className="block text-xs font-semibold text-[#111827] dark:text-zinc-200 mb-2.5">
              Rate your experience
            </label>
            <div className="flex items-center gap-2.5">
              {[1, 2, 3, 4, 5].map((star) => {
                const filled = star <= activeStars;
                return (
                  <button
                    key={star}
                    type="button"
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(0)}
                    onClick={() => setRating(star)}
                    aria-label={`Rate ${star} out of 5 stars`}
                    className="p-0.5 rounded transition-transform hover:scale-110 focus:outline-none"
                  >
                    <Star
                      className={`w-6 h-6 transition-colors ${
                        filled
                          ? "text-[#F59E0B] fill-[#F59E0B]"
                          : "text-slate-300 dark:text-zinc-600 fill-slate-300/40 dark:fill-zinc-700/60"
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Written Feedback */}
          <div>
            <label
              htmlFor="feedback-textarea"
              className="block text-xs font-semibold text-[#111827] dark:text-zinc-200 mb-2"
            >
              Feedback
            </label>
            <textarea
              id="feedback-textarea"
              rows={4}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Help us understand more... (Optional)"
              className="w-full px-3 py-2.5 rounded-lg border border-[#E5E7EB] dark:border-[#2C2C36] bg-[#F9FAFB] dark:bg-[#141418] text-xs text-[#111827] dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-[#6E4AFF] resize-none"
            />
          </div>

          {/* Footer Buttons */}
          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-medium border border-[#E5E7EB] dark:border-[#2C2C36] bg-white dark:bg-[#22222A] text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-[#2A2A34] transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={rating < 1 || submitting}
              className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#6E4AFF] hover:bg-[#5B45F8] text-white disabled:opacity-45 disabled:cursor-not-allowed transition"
            >
              {submitting ? "Sharing..." : "Share"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
