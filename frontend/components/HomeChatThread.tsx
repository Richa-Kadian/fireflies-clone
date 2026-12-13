"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUp, Check, Copy, Share2, Sparkles, ThumbsDown, ThumbsUp } from "lucide-react";
import type { ChatConversation } from "@/lib/types";
import { useToast } from "./ToastContext";

interface HomeChatThreadProps {
  conversation: ChatConversation;
  sending: boolean;
  onSendFollowUp: (question: string) => void;
}

export default function HomeChatThread({
  conversation,
  sending,
  onSendFollowUp,
}: HomeChatThreadProps) {
  const { toast } = useToast();
  const [followUp, setFollowUp] = useState("");
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [rated, setRated] = useState<Record<number, "up" | "down">>({});
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [conversation.messages.length, sending]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = followUp.trim();
    if (!q || sending) return;
    setFollowUp("");
    onSendFollowUp(q);
  };

  const copyMessage = async (id: number, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      toast("Response copied to clipboard.", "success");
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      toast("Unable to copy in this browser.", "error");
    }
  };

  const suggestedFollowUps = conversation.meeting_id
    ? [
        "What are the action items?",
        "Who attended this meeting?",
        "Summarize the key takeaways",
      ]
    : ["Summarize a meeting transcript", "List open action items"];

  return (
    <div className="flex-1 flex flex-col min-h-0 max-w-3xl w-full mx-auto px-4 sm:px-6 pt-4 pb-6">
      {/* Scrollable Conversation History */}
      <div className="flex-1 overflow-y-auto space-y-6 pr-1 pb-4">
        {conversation.messages.map((msg) =>
          msg.role === "user" ? (
            <div key={msg.id} className="flex justify-end">
              <div className="max-w-[82%] rounded-2xl bg-[#F3F4F6] dark:bg-[#232328] px-4 py-2.5 text-sm text-[#111827] dark:text-zinc-100">
                {msg.content}
              </div>
            </div>
          ) : (
            <div key={msg.id} className="space-y-3">
              <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-zinc-400">
                <Sparkles className="w-3.5 h-3.5 text-[#6E4AFF]" />
                <span>
                  {msg.meeting_title ? `AskFred · ${msg.meeting_title}` : "AskFred"}
                </span>
              </div>

              <div className="text-sm text-[#111827] dark:text-zinc-200 leading-relaxed whitespace-pre-line">
                {msg.content}
              </div>

              {msg.citations && msg.citations.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {msg.citations.map((c, idx) => (
                    <Link
                      key={`${msg.id}-${idx}`}
                      href={`/meetings/${c.meeting_id || msg.meeting_id}?t=${Math.floor(
                        c.start_time
                      )}&from=home`}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-[#E5E7EB] dark:border-[#2A2A30] bg-white dark:bg-[#18181C] hover:border-[#6E4AFF] text-[11px] font-medium text-slate-600 dark:text-zinc-300 transition"
                    >
                      <span className="font-mono text-[#6E4AFF] dark:text-[#9F8CFF]">
                        {c.timestamp}
                      </span>
                      <span>{c.speaker}</span>
                    </Link>
                  ))}
                </div>
              )}

              {/* Copy, Share, Feedback Controls */}
              <div className="flex items-center gap-2 pt-1 text-slate-400">
                <button
                  type="button"
                  onClick={() => {
                    copyMessage(msg.id, msg.content);
                  }}
                  title="Share or copy"
                  aria-label="Share response"
                  className="p-1 rounded hover:text-slate-600 dark:hover:text-zinc-200 hover:bg-slate-100 dark:hover:bg-[#1E1E24] transition"
                >
                  <Share2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => copyMessage(msg.id, msg.content)}
                  title="Copy response"
                  aria-label="Copy response"
                  className="p-1 rounded hover:text-slate-600 dark:hover:text-zinc-200 hover:bg-slate-100 dark:hover:bg-[#1E1E24] transition"
                >
                  {copiedId === msg.id ? (
                    <Check className="w-3.5 h-3.5 text-emerald-500" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRated((prev) => ({ ...prev, [msg.id]: "up" }));
                    toast("Thanks for your feedback!", "success");
                  }}
                  title="Helpful"
                  aria-label="Thumbs up"
                  className={`p-1 rounded hover:bg-slate-100 dark:hover:bg-[#1E1E24] transition ${
                    rated[msg.id] === "up" ? "text-emerald-500" : "hover:text-slate-600 dark:hover:text-zinc-200"
                  }`}
                >
                  <ThumbsUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRated((prev) => ({ ...prev, [msg.id]: "down" }));
                    toast("Feedback noted.", "info");
                  }}
                  title="Not helpful"
                  aria-label="Thumbs down"
                  className={`p-1 rounded hover:bg-slate-100 dark:hover:bg-[#1E1E24] transition ${
                    rated[msg.id] === "down" ? "text-rose-500" : "hover:text-slate-600 dark:hover:text-zinc-200"
                  }`}
                >
                  <ThumbsDown className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )
        )}

        {sending && (
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <span className="w-2 h-2 rounded-full bg-[#6E4AFF] animate-pulse" />
            <span>Thinking...</span>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Suggested Follow-Ups + Bottom Follow-Up Input */}
      <div className="pt-2 space-y-2.5 shrink-0">
        <div className="flex flex-wrap gap-2">
          {suggestedFollowUps.map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => onSendFollowUp(chip)}
              disabled={sending}
              className="px-3 py-1.5 rounded-lg border border-[#E5E7EB] dark:border-[#2A2A30] bg-white dark:bg-[#1B1B20] hover:border-[#6E4AFF] text-xs font-medium text-slate-700 dark:text-zinc-200 transition"
            >
              {chip}
            </button>
          ))}
        </div>

        <form
          onSubmit={handleSubmit}
          className="rounded-xl border border-[#E5E7EB] dark:border-[#2A2A30] bg-white dark:bg-[#16161A] px-3.5 py-2.5 flex items-center gap-2 focus-within:border-[#6E4AFF]/70 transition"
        >
          <input
            type="text"
            value={followUp}
            onChange={(e) => setFollowUp(e.target.value)}
            placeholder="Ask a follow-up question or anything..."
            className="flex-1 bg-transparent text-sm text-[#111827] dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={!followUp.trim() || sending}
            aria-label="Send follow-up"
            className="w-8 h-8 rounded-lg bg-[#6E4AFF] hover:bg-[#5B45F8] disabled:opacity-40 text-white flex items-center justify-center transition shrink-0"
          >
            <ArrowUp className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
