"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, X } from "lucide-react";
import AppShell from "@/components/AppShell";
import HomeSidebar from "@/components/HomeSidebar";
import { useToast } from "@/components/ToastContext";
import { api } from "@/lib/api";
import type { ChatConversationSummary } from "@/lib/types";

const DRAFT_WORDS = [
  "Hi",
  "Max,",
  "We've",
  "shared",
  "your",
  "feedback",
  "with",
  "the",
  "product",
  "team",
  "and",
  "scheduled",
  "a",
  "follow-up",
  "for",
  "Thursday.",
];

function GmailIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path fill="#4285F4" d="M3 7.5V18a1.5 1.5 0 0 0 1.5 1.5H7V11L3 7.5z" />
      <path fill="#34A853" d="M21 7.5V18a1.5 1.5 0 0 1-1.5 1.5H17V11l4-3.5z" />
      <path fill="#FBBC05" d="M17 11V6.2L21 7.5 17 11z" />
      <path fill="#EA4335" d="M7 11V6.2L12 10l5-3.8V11l-5 3.8L7 11z" />
      <path fill="#C5221F" d="M3 7.5 7 6.2V11L3 7.5z" />
    </svg>
  );
}

function OutlookIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <rect x="10" y="4" width="11" height="16" rx="2" fill="#0364B8" />
      <rect x="3" y="6" width="11" height="12" rx="2" fill="#28A8EA" />
      <text x="6.3" y="15" fill="white" fontSize="8" fontWeight="bold">
        O
      </text>
    </svg>
  );
}

export default function EmailAssistantPage() {
  const { toast } = useToast();
  const [chats, setChats] = useState<ChatConversationSummary[]>([]);
  const [slide, setSlide] = useState<0 | 1>(1);
  const [wordCount, setWordCount] = useState(DRAFT_WORDS.length);
  const [connectOpen, setConnectOpen] = useState(false);

  useEffect(() => {
    api
      .listChats()
      .then(setChats)
      .catch(() => {});
  }, []);

  useEffect(() => {
    const cycle = setInterval(() => {
      setSlide((s) => {
        const next = s === 0 ? 1 : 0;
        if (next === 1) setWordCount(0);
        return next;
      });
    }, 4500);
    return () => clearInterval(cycle);
  }, []);

  useEffect(() => {
    if (slide !== 1 || wordCount >= DRAFT_WORDS.length) return;
    const t = setTimeout(() => setWordCount((c) => c + 1), 110);
    return () => clearTimeout(t);
  }, [slide, wordCount]);

  return (
    <AppShell pageTitle="Email Assistant" compactRail homeHeader hideMobileHeader>
      <div className="flex-1 flex min-h-0 bg-white dark:bg-[#111114] relative">
        <HomeSidebar chats={chats} activeSection="email" />

        <div className="flex-1 overflow-y-auto flex flex-col items-center justify-center px-4 sm:px-8 py-10 text-center space-y-6">
          {/* Top Centered Pill */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-[#E5E7EB] dark:border-[#27272C] bg-white dark:bg-[#1B1B20] text-xs font-medium text-[#111827] dark:text-zinc-100">
            <GmailIcon className="w-3.5 h-3.5" />
            <span>Email Assistant</span>
          </div>

          {/* Animated Auto Label / Auto Draft Card */}
          <div className="w-full max-w-[340px] overflow-hidden">
            <div
              className="flex transition-transform duration-500 ease-in-out"
              style={{ transform: `translateX(-${slide * 100}%)` }}
            >
              {/* Slide 0: Auto Label */}
              <div className="w-full shrink-0 px-1 space-y-3">
                <div className="rounded-xl border border-[#EAECF0] dark:border-[#27272C] bg-[#F9FAFB] dark:bg-[#16161A] p-4 text-left space-y-2.5 min-h-[148px]">
                  <p className="text-[11px] font-semibold text-slate-400">Inbox</p>
                  <div className="flex items-center justify-between gap-2 text-xs py-1">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-semibold text-[#111827] dark:text-white">Stripe</span>
                      <span className="text-slate-500 dark:text-zinc-400 truncate">
                        Failed Billing
                      </span>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-500 text-[10px] font-semibold shrink-0">
                      Critical
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-xs py-1">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-semibold text-[#111827] dark:text-white">Janice</span>
                      <span className="text-slate-500 dark:text-zinc-400 truncate">
                        Share contract
                      </span>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-500 text-[10px] font-semibold shrink-0">
                      Task
                    </span>
                  </div>
                </div>
                <p className="text-xs font-medium text-slate-500 dark:text-zinc-400">Auto Label</p>
              </div>

              {/* Slide 1: Auto Draft */}
              <div className="w-full shrink-0 px-1 space-y-3">
                <div className="rounded-xl border border-[#EAECF0] dark:border-[#27272C] bg-[#F9FAFB] dark:bg-[#16161A] p-4 text-left space-y-3 min-h-[148px] flex flex-col justify-between">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-zinc-400">
                      <GmailIcon className="w-3.5 h-3.5" />
                      <span>janice@acme.com</span>
                    </div>
                    <p className="text-xs leading-relaxed text-[#111827] dark:text-zinc-100 min-h-[42px]">
                      <span className="bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 px-1 rounded">
                        {DRAFT_WORDS.slice(0, wordCount).join(" ")}
                      </span>
                      <span className="inline-block w-1.5 h-3.5 bg-[#6E4AFF] ml-0.5 animate-pulse align-middle" />
                    </p>
                  </div>
                  <div>
                    <span className="inline-flex items-center px-3 py-1 rounded-md bg-[#2563EB] text-white text-[11px] font-semibold">
                      Send
                    </span>
                  </div>
                </div>
                <p className="text-xs font-medium text-slate-500 dark:text-zinc-400">Auto Draft</p>
              </div>
            </div>
          </div>

          <div className="space-y-1.5 max-w-md">
            <h1 className="text-base font-semibold text-[#111827] dark:text-white">
              Your inbox, sorted before your first coffee.
            </h1>
            <p className="text-xs text-slate-500 dark:text-zinc-400 leading-relaxed">
              Email Assistant triages your emails, drafts replies, and suggests follow-ups. You
              review and send.
            </p>
          </div>

          <div className="space-y-3">
            <button
              type="button"
              onClick={() => setConnectOpen(true)}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-[#6E4AFF] hover:bg-[#5B45F8] text-white text-xs font-semibold transition"
            >
              <span>Connect Inbox</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>

            <div className="flex items-center justify-center gap-2 text-[11px] text-slate-500 dark:text-zinc-400">
              <span>Works with</span>
              <GmailIcon className="w-3.5 h-3.5" />
              <OutlookIcon className="w-3.5 h-3.5" />
            </div>
          </div>
        </div>

        {/* Floating Get Started & Help buttons */}
        <div className="hidden sm:flex items-center gap-2.5 fixed bottom-4 right-5 z-20">
          <Link
            href="/ai-skills"
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-[#E5E7EB] dark:border-[#2A2A32] bg-white dark:bg-[#18181D] text-xs font-medium text-[#111827] dark:text-zinc-200 shadow-lg hover:border-[#6E4AFF] transition"
          >
            <span className="w-3.5 h-3.5 rounded-full border-2 border-[#6E4AFF]/40 border-t-[#6E4AFF]" />
            <span>Get started · 0/7</span>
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

      {/* Connect Inbox Provider Selection Modal (Demo Placeholder) */}
      {connectOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          onClick={() => setConnectOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Connect Inbox"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl border border-[#EAECF0] dark:border-[#27272C] bg-white dark:bg-[#16161A] shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-[#EAECF0] dark:border-[#27272C] flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#111827] dark:text-white">
                Connect Inbox
              </h2>
              <button
                type="button"
                onClick={() => setConnectOpen(false)}
                aria-label="Close Connect Inbox modal"
                className="p-1 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <p className="text-slate-500 dark:text-zinc-400 leading-relaxed">
                External email OAuth is not configured in this local demo. No real inbox will be
                connected or emails sent.
              </p>
              <button
                type="button"
                onClick={() => {
                  setConnectOpen(false);
                  toast("Gmail OAuth is a demo placeholder in this workspace.", "info");
                }}
                className="w-full flex items-center justify-center gap-2.5 py-2.5 px-4 rounded-xl border border-[#EAECF0] dark:border-[#2A2A30] bg-[#F9FAFB] dark:bg-[#1D1D22] hover:border-[#6E4AFF] font-semibold text-[#111827] dark:text-white transition"
              >
                <GmailIcon className="w-4 h-4" />
                <span>Connect Google / Gmail (Demo)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setConnectOpen(false);
                  toast("Outlook OAuth is a demo placeholder in this workspace.", "info");
                }}
                className="w-full flex items-center justify-center gap-2.5 py-2.5 px-4 rounded-xl border border-[#EAECF0] dark:border-[#2A2A30] bg-[#F9FAFB] dark:bg-[#1D1D22] hover:border-[#6E4AFF] font-semibold text-[#111827] dark:text-white transition"
              >
                <OutlookIcon className="w-4 h-4" />
                <span>Connect Microsoft Outlook (Demo)</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
