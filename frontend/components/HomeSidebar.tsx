"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bot,
  Calendar,
  CalendarPlus,
  Layers,
  ListChecks,
  Plus,
  Radio,
  Search,
  Trash2,
  X,
} from "lucide-react";
import type { ChatConversationSummary } from "@/lib/types";
import type { HomeSection } from "./HomeWorkspace";

interface HomeSidebarProps {
  chats: ChatConversationSummary[];
  activeChatId?: number | null;
  activeSection?: HomeSection;
  onSelectSection?: (section: HomeSection) => void;
  onNewChat?: () => void;
  onSelectChat?: (chatId: number) => void;
  onDeleteChat?: (chatId: number) => void;
}

export default function HomeSidebar({
  chats,
  activeChatId = null,
  activeSection,
  onNewChat,
  onSelectChat,
  onDeleteChat,
}: HomeSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [chatSearchOpen, setChatSearchOpen] = useState(false);
  const [chatFilter, setChatFilter] = useState("");

  const filteredChats = useMemo(() => {
    const q = chatFilter.trim().toLowerCase();
    if (!q) return chats;
    return chats.filter((c) => c.title.toLowerCase().includes(q));
  }, [chats, chatFilter]);

  const isDailyBriefRoute = pathname.startsWith("/ai-skills/DailyBrief");
  const isMeetingPrepRoute = pathname.startsWith("/welcome/meeting-prep");
  const isTasksRoute = pathname.startsWith("/welcome/tasks");
  const isEmailRoute = pathname.startsWith("/assistants/email");
  const isSlackRoute = pathname.startsWith("/assistants/slack");

  const handleNewChatClick = () => {
    if (onNewChat && pathname === "/home") {
      onNewChat();
    } else {
      router.push("/home");
    }
  };

  const handleChatClick = (id: number) => {
    if (onSelectChat && pathname === "/home") {
      onSelectChat(id);
    } else {
      router.push(`/home?chatId=${id}`);
    }
  };

  const navButtonCls = (active: boolean) =>
    `w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium transition text-left ${
      active
        ? "bg-slate-200/80 dark:bg-[#232328] text-[#111827] dark:text-white"
        : "text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-[#1A1A1F]"
    }`;

  return (
    <aside className="hidden sm:flex w-48 lg:w-56 shrink-0 border-r border-[#EAECF0] dark:border-[#222227] bg-[#FAFAFB] dark:bg-[#0D0D10] flex-col justify-between p-3">
      <div className="space-y-3 overflow-y-auto min-h-0 flex-1">
        <button
          type="button"
          onClick={handleNewChatClick}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg border border-[#E5E7EB] dark:border-[#2A2A30] bg-white dark:bg-[#1B1B20] hover:bg-slate-50 dark:hover:bg-[#222228] text-[13px] font-medium text-[#111827] dark:text-zinc-100 transition"
        >
          <Plus className="w-3.5 h-3.5 text-slate-500 dark:text-zinc-400" />
          <span>New Chat</span>
        </button>

        <nav aria-label="Home assistant navigation" className="space-y-0.5">
          <Link
            href="/ai-skills/DailyBrief"
            className={navButtonCls(isDailyBriefRoute || activeSection === "daily_brief")}
          >
            <Radio className="w-4 h-4 text-slate-500 dark:text-zinc-400 shrink-0" />
            <span>Daily Brief</span>
          </Link>

          <Link
            href="/welcome/meeting-prep"
            className={navButtonCls(isMeetingPrepRoute || activeSection === "meeting_prep")}
          >
            <Calendar className="w-4 h-4 text-slate-500 dark:text-zinc-400 shrink-0" />
            <span>Meeting Prep</span>
          </Link>

          <Link href="/calendar" className={navButtonCls(pathname.startsWith("/calendar"))}>
            <CalendarPlus className="w-4 h-4 text-slate-500 dark:text-zinc-400 shrink-0" />
            <span>Scheduler</span>
          </Link>

          <Link
            href="/welcome/tasks"
            className={navButtonCls(isTasksRoute || activeSection === "tasks")}
          >
            <ListChecks className="w-4 h-4 text-slate-500 dark:text-zinc-400 shrink-0" />
            <span>Task Manager</span>
          </Link>

          <Link
            href="/assistants/email"
            className={navButtonCls(isEmailRoute || activeSection === "email")}
          >
            <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
              <path fill="#4285F4" d="M3 7.5V18a1.5 1.5 0 0 0 1.5 1.5H7V11L3 7.5z" />
              <path fill="#34A853" d="M21 7.5V18a1.5 1.5 0 0 1-1.5 1.5H17V11l4-3.5z" />
              <path fill="#FBBC05" d="M17 11V6.2L21 7.5 17 11z" />
              <path fill="#EA4335" d="M7 11V6.2L12 10l5-3.8V11l-5 3.8L7 11z" />
              <path fill="#C5221F" d="M3 7.5 7 6.2V11L3 7.5z" />
            </svg>
            <span>Email Assistant</span>
          </Link>

          <Link
            href="/assistants/slack"
            className={navButtonCls(isSlackRoute || activeSection === "slack")}
          >
            <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
              <path fill="#E01E5A" d="M6.5 14a1.5 1.5 0 1 1-1.5-1.5h1.5V14zm.75 0a1.5 1.5 0 1 1 3 0v3.75a1.5 1.5 0 1 1-3 0V14z" />
              <path fill="#36C5F0" d="M10 6.5A1.5 1.5 0 1 1 11.5 5v1.5H10zm0 .75a1.5 1.5 0 1 1 0 3H6.25a1.5 1.5 0 1 1 0-3H10z" />
              <path fill="#2EB67D" d="M17.5 10a1.5 1.5 0 1 1 1.5 1.5h-1.5V10zm-.75 0a1.5 1.5 0 1 1-3 0V6.25a1.5 1.5 0 1 1 3 0V10z" />
              <path fill="#ECB22E" d="M14 17.5a1.5 1.5 0 1 1-1.5 1.5v-1.5H14zm0-.75a1.5 1.5 0 1 1 0-3h3.75a1.5 1.5 0 1 1 0 3H14z" />
            </svg>
            <span>Slack Assistant</span>
          </Link>

          <Link
            href="/bots"
            className={navButtonCls(pathname.startsWith("/bots") || activeSection === "fred_bots")}
          >
            <Bot className="w-4 h-4 text-[#7B5CFA] shrink-0" />
            <span>Fred Bots</span>
          </Link>
        </nav>

        {/* Chats History + Search Control */}
        <div className="pt-3 border-t border-[#EAECF0] dark:border-[#222227] space-y-2 px-1">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-semibold text-slate-500 dark:text-zinc-400">Chats</p>
            <button
              type="button"
              onClick={() => {
                setChatSearchOpen((o) => !o);
                if (chatSearchOpen) setChatFilter("");
              }}
              title="Search chats"
              aria-label="Search chats"
              className="p-1 rounded text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 transition"
            >
              {chatSearchOpen ? <X className="w-3 h-3" /> : <Search className="w-3 h-3" />}
            </button>
          </div>

          {chatSearchOpen && (
            <input
              type="text"
              value={chatFilter}
              onChange={(e) => setChatFilter(e.target.value)}
              placeholder="Search chats..."
              autoFocus
              className="w-full px-2 py-1 rounded-md border border-[#E5E7EB] dark:border-[#2A2A30] bg-white dark:bg-[#16161B] text-[11px] focus:outline-none focus:ring-1 focus:ring-[#6E4AFF]"
            />
          )}

          {filteredChats.length === 0 ? (
            <p className="text-xs text-slate-400 dark:text-zinc-500">
              {chats.length === 0 ? "No chats yet" : "No matching chats"}
            </p>
          ) : (
            <div className="space-y-0.5">
              {filteredChats.map((c) => {
                const isSelected = activeChatId === c.id && pathname === "/home";
                return (
                  <div
                    key={c.id}
                    className={`group flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs transition ${
                      isSelected
                        ? "bg-slate-200/80 dark:bg-[#232328] text-[#111827] dark:text-white font-medium"
                        : "text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-[#1A1A1F]"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleChatClick(c.id)}
                      className="flex-1 text-left truncate"
                      title={c.title}
                    >
                      {c.title}
                    </button>
                    {onDeleteChat && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteChat(c.id);
                        }}
                        aria-label={`Delete chat ${c.title}`}
                        className="opacity-0 group-hover:opacity-100 p-0.5 text-slate-400 hover:text-rose-500 transition ml-1 shrink-0"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <Link
        href="/integrations"
        className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-[#1A1A1F] transition border-t border-[#EAECF0] dark:border-[#222227] pt-3"
      >
        <Layers className="w-4 h-4 text-slate-400" />
        <span>Connectors</span>
      </Link>
    </aside>
  );
}
