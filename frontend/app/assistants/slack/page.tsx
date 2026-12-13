"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Bot, Send, X } from "lucide-react";
import AppShell from "@/components/AppShell";
import HomeSidebar from "@/components/HomeSidebar";
import { useToast } from "@/components/ToastContext";
import { api } from "@/lib/api";
import type { ChatConversationSummary } from "@/lib/types";

function SlackLogo({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path fill="#E01E5A" d="M6.5 14a1.5 1.5 0 1 1-1.5-1.5h1.5V14zm.75 0a1.5 1.5 0 1 1 3 0v3.75a1.5 1.5 0 1 1-3 0V14z" />
      <path fill="#36C5F0" d="M10 6.5A1.5 1.5 0 1 1 11.5 5v1.5H10zm0 .75a1.5 1.5 0 1 1 0 3H6.25a1.5 1.5 0 1 1 0-3H10z" />
      <path fill="#2EB67D" d="M17.5 10a1.5 1.5 0 1 1 1.5 1.5h-1.5V10zm-.75 0a1.5 1.5 0 1 1-3 0V6.25a1.5 1.5 0 1 1 3 0V10z" />
      <path fill="#ECB22E" d="M14 17.5a1.5 1.5 0 1 1-1.5 1.5v-1.5H14zm0-.75a1.5 1.5 0 1 1 0-3h3.75a1.5 1.5 0 1 1 0 3H14z" />
    </svg>
  );
}

export default function SlackAssistantPage() {
  const { toast } = useToast();
  const [chats, setChats] = useState<ChatConversationSummary[]>([]);
  const [connectOpen, setConnectOpen] = useState(false);

  useEffect(() => {
    api
      .listChats()
      .then(setChats)
      .catch(() => {});
  }, []);

  return (
    <AppShell pageTitle="Slack Assistant" compactRail homeHeader hideMobileHeader>
      <div className="flex-1 flex min-h-0 bg-white dark:bg-[#111114] relative">
        <HomeSidebar chats={chats} activeSection="slack" />

        <div className="flex-1 overflow-y-auto flex flex-col items-center justify-center px-4 sm:px-8 py-10 text-center space-y-6">
          {/* Top Centered Pill */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-[#E5E7EB] dark:border-[#27272C] bg-white dark:bg-[#1B1B20] text-xs font-medium text-[#111827] dark:text-zinc-100">
            <SlackLogo className="w-3.5 h-3.5" />
            <span>Slack Assistant</span>
          </div>

          {/* Slack Thread Demonstration Card */}
          <div className="w-full max-w-[360px] rounded-xl border border-[#EAECF0] dark:border-[#27272C] bg-[#F9FAFB] dark:bg-[#16161A] p-4 text-left space-y-3.5">
            <div className="flex items-start gap-2.5 text-xs">
              <div className="w-7 h-7 rounded-md bg-emerald-600 text-white font-semibold flex items-center justify-center shrink-0">
                S
              </div>
              <div className="space-y-1 min-w-0">
                <div>
                  <span className="font-semibold text-[#111827] dark:text-white">Sam</span>{" "}
                  <span className="text-[#38BDF8] font-medium">@Fireflies</span>{" "}
                  <span className="text-slate-600 dark:text-zinc-300">
                    summarize the conversation
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-start gap-2.5 text-xs pl-2 border-l-2 border-[#6E4AFF]">
              <div className="w-7 h-7 rounded-md bg-[#6E4AFF] text-white flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4" />
              </div>
              <div className="space-y-1 min-w-0 flex-1">
                <p className="font-semibold text-[#111827] dark:text-white">Fireflies</p>
                <p className="text-[11px] font-medium text-slate-600 dark:text-zinc-300">
                  Summary of the thread
                </p>
                <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                  • Sam confirmed the Q3 launch timeline
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-lg border border-[#E5E7EB] dark:border-[#2A2A30] bg-white dark:bg-[#1B1B20] px-3 py-2 text-[11px]">
              <span>
                <span className="text-[#38BDF8] font-medium">@Fireflies</span>{" "}
                <span className="text-slate-500 dark:text-zinc-400">Recap this thread</span>
              </span>
              <span className="w-5 h-5 rounded bg-emerald-600 text-white flex items-center justify-center">
                <Send className="w-3 h-3" />
              </span>
            </div>
          </div>

          <div className="space-y-1.5 max-w-md">
            <h1 className="text-base font-semibold text-[#111827] dark:text-white">
              Bring Fireflies into Slack
            </h1>
            <p className="text-xs text-slate-500 dark:text-zinc-400">
              Tag @Fireflies. Get answers, summaries, and more.
            </p>
          </div>

          <div className="space-y-3">
            <button
              type="button"
              onClick={() => setConnectOpen(true)}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-[#6E4AFF] hover:bg-[#5B45F8] text-white text-xs font-semibold transition"
            >
              <span>Connect Slack</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>

            <div className="flex items-center justify-center gap-2 text-[11px] text-slate-500 dark:text-zinc-400">
              <Bot className="w-3.5 h-3.5 text-[#6E4AFF]" />
              <span>+</span>
              <SlackLogo className="w-3.5 h-3.5" />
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

      {/* Connect Slack Demo Modal */}
      {connectOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          onClick={() => setConnectOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Connect Slack"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl border border-[#EAECF0] dark:border-[#27272C] bg-white dark:bg-[#16161A] shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-[#EAECF0] dark:border-[#27272C] flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#111827] dark:text-white">
                Connect Slack
              </h2>
              <button
                type="button"
                onClick={() => setConnectOpen(false)}
                aria-label="Close Connect Slack modal"
                className="p-1 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <p className="text-slate-500 dark:text-zinc-400 leading-relaxed">
                Slack workspace OAuth is not configured in this local demo. No real Slack
                workspace will be connected.
              </p>
              <button
                type="button"
                onClick={() => {
                  setConnectOpen(false);
                  toast("Slack OAuth is a demo placeholder in this workspace.", "info");
                }}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#6E4AFF] hover:bg-[#5B45F8] text-white font-semibold transition"
              >
                <SlackLogo className="w-4 h-4" />
                <span>Authorize Slack (Demo)</span>
              </button>
              <Link
                href="/integrations"
                onClick={() => setConnectOpen(false)}
                className="block w-full text-center py-2 px-4 rounded-xl border border-[#EAECF0] dark:border-[#2A2A30] text-slate-600 dark:text-zinc-300 hover:border-[#6E4AFF] transition"
              >
                View Integrations Directory
              </Link>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
