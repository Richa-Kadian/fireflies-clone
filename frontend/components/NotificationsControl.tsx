"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, CheckCheck, X } from "lucide-react";
import { api } from "@/lib/api";
import {
  buildDerivedNotifications,
  loadReadNotificationIds,
  saveReadNotificationIds,
  type AppNotification,
  type NotificationCategory,
} from "@/lib/notifications";
import type { MeetingListItem, ScheduledMeeting } from "@/lib/types";

export default function NotificationsControl() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<NotificationCategory>("all");
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [readIds, setReadIds] = useState<Set<string>>(new Set());
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const stored = loadReadNotificationIds();
    queueMicrotask(() => setReadIds(stored));
    Promise.all([
      api.listMeetings().catch(() => [] as MeetingListItem[]),
      api.listScheduledMeetings().catch(() => [] as ScheduledMeeting[]),
    ]).then(([meetings, scheduled]) => {
      setNotifications(buildDerivedNotifications(meetings, scheduled, stored));
    });
  }, []);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const markRead = (id: string) => {
    const next = new Set(readIds);
    next.add(id);
    setReadIds(next);
    saveReadNotificationIds(next);
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  const markAllRead = () => {
    const next = new Set(readIds);
    for (const n of notifications) next.add(n.id);
    setReadIds(next);
    saveReadNotificationIds(next);
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const unreadCount = notifications.filter((n) => !n.read).length;
  const visible =
    tab === "all" ? notifications : notifications.filter((n) => n.category === tab);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="p-1.5 rounded-lg text-slate-500 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-[#1E1E26] relative transition"
        aria-label="Notifications"
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="min-w-[14px] h-[14px] px-1 rounded-full bg-rose-500 text-white text-[9px] font-bold flex items-center justify-center absolute -top-0.5 -right-0.5">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="fixed md:absolute right-3 md:right-0 top-14 md:top-auto md:mt-2 w-[calc(100vw-1.5rem)] max-w-sm md:w-96 rounded-xl border border-[#EAECF0] dark:border-[#2A2A32] bg-white dark:bg-[#1A1A20] shadow-2xl p-3 z-50 space-y-2.5">
          <div className="flex items-center justify-between border-b border-[#EAECF0] dark:border-[#2A2A32] pb-2">
            <div className="flex items-center gap-1 text-[11px] font-medium">
              {(
                [
                  { id: "all", label: "All" },
                  { id: "updates", label: "Updates" },
                  { id: "auto_fill", label: "Auto-Fill" },
                  { id: "status", label: "Status" },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`px-2 py-1 rounded-md ${
                    tab === t.id
                      ? "bg-[#F1EFFD] dark:bg-[#23203A] text-[#5B45F8] dark:text-[#9F8CFF]"
                      : "text-slate-500 dark:text-zinc-400 hover:text-slate-700"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1.5">
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={markAllRead}
                  title="Mark all as read"
                  className="text-[11px] text-[#6E4AFF] hover:underline flex items-center gap-0.5"
                >
                  <CheckCheck className="w-3 h-3" />
                  Read all
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close notifications"
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="space-y-1.5 text-xs max-h-72 overflow-y-auto">
            {visible.length === 0 ? (
              <div className="py-6 text-center text-slate-400">
                No notifications in this category.
              </div>
            ) : (
              visible.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => {
                    markRead(n.id);
                    setOpen(false);
                    if (n.href) router.push(n.href);
                  }}
                  className={`w-full text-left p-2.5 rounded-lg border transition ${
                    n.read
                      ? "bg-[#F9FAFB] dark:bg-[#121216] border-[#EAECF0] dark:border-[#2A2A32] opacity-80"
                      : "bg-[#F1EFFD]/50 dark:bg-[#23203A]/50 border-[#6E4AFF]/30"
                  } hover:border-[#6E4AFF]`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold text-[#111827] dark:text-white truncate">
                      {n.title}
                    </p>
                    {!n.read && <span className="w-2 h-2 rounded-full bg-[#6E4AFF] shrink-0" />}
                  </div>
                  <p className="text-slate-500 dark:text-zinc-400 mt-0.5 line-clamp-2">
                    {n.description}
                  </p>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
