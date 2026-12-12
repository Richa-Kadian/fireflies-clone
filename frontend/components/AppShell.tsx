"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  BookOpen,
  Bot,
  Calendar,
  CalendarPlus,
  ChevronDown,
  Gift,
  Home,
  Layers,
  LogOut,
  Mic,
  Moon,
  Plus,
  Search,
  Settings,
  Smile,
  Sparkles,
  Sun,
  Upload,
  User,
  UserPlus,
  Video,
  X,
  Zap,
} from "lucide-react";
import { api } from "@/lib/api";
import { formatTimestamp } from "@/lib/format";
import type { GlobalSearchHit, MeetingDetail } from "@/lib/types";
import { useTheme } from "./ThemeContext";
import { useToast } from "./ToastContext";
import CaptureSheet from "./CaptureSheet";
import CreateMeetingModal, { type CaptureTab } from "./CreateMeetingModal";
import FeedbackModal from "./FeedbackModal";
import NotificationsControl from "./NotificationsControl";

interface AppShellProps {
  children: React.ReactNode;
  onMeetingCreated?: (meeting: MeetingDetail) => void;
  compactRail?: boolean;
  pageTitle?: string;
  headerRight?: React.ReactNode;
  hideMobileHeader?: boolean;
  hideMobileNav?: boolean;
}

export default function AppShell({
  children,
  onMeetingCreated,
  compactRail = false,
  pageTitle,
  headerRight,
  hideMobileHeader = false,
  hideMobileNav = false,
}: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { dark, toggleDark } = useTheme();
  const { toast } = useToast();

  const [captureSheetOpen, setCaptureSheetOpen] = useState(false);
  const [captureMenuOpen, setCaptureMenuOpen] = useState(false);
  const captureMenuRef = useRef<HTMLDivElement>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [captureTab, setCaptureTab] = useState<CaptureTab>("live");
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteEmails, setInviteEmails] = useState("");
  const [feedbackOpen, setFeedbackOpen] = useState(false);

  // Top profile dropdown & demo logout state
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [signedOut, setSignedOut] = useState(false);
  const [storageMinutes, setStorageMinutes] = useState<number>(24);
  const [meetingsCount, setMeetingsCount] = useState<number>(5);
  const profileRef = useRef<HTMLDivElement>(null);

  const [globalQuery, setGlobalQuery] = useState("");
  const [globalHits, setGlobalHits] = useState<GlobalSearchHit[]>([]);
  const [searchFocused, setSearchFocused] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Restore demo sign-out state & compute local storage usage from meetings
  useEffect(() => {
    if (sessionStorage.getItem("ff_demo_signed_out") === "1") {
      queueMicrotask(() => setSignedOut(true));
    }
    api
      .listMeetings()
      .then((list) => {
        setMeetingsCount(list.length);
        const totalMins = Math.round(
          list.reduce((acc, m) => acc + (m.duration_seconds || 0), 0) / 60
        );
        setStorageMinutes(totalMins);
      })
      .catch(() => { });
  }, []);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
        setSearchFocused(true);
      }
      if (e.key === "Escape") {
        setProfileMenuOpen(false);
        setCaptureMenuOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    const q = globalQuery.trim();
    if (q.length < 2) return;
    const timer = setTimeout(async () => {
      try {
        const hits = await api.globalSearch(q);
        setGlobalHits(hits);
      } catch {
        setGlobalHits([]);
      }
    }, 220);
    return () => clearTimeout(timer);
  }, [globalQuery]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchFocused(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileMenuOpen(false);
      }
      if (captureMenuRef.current && !captureMenuRef.current.contains(e.target as Node)) {
        setCaptureMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleCreated = (meeting: MeetingDetail) => {
    if (onMeetingCreated) {
      onMeetingCreated(meeting);
    }
    router.push(`/meetings/${meeting.id}`);
  };

  const handleLogout = () => {
    setProfileMenuOpen(false);
    sessionStorage.setItem("ff_demo_signed_out", "1");
    setSignedOut(true);
    toast("Signed out of demo session", "info");
  };

  const handleDemoSignIn = () => {
    sessionStorage.removeItem("ff_demo_signed_out");
    setSignedOut(false);
    toast("Signed in as Richa Kadian (Demo User)");
  };

  if (signedOut) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F9FAFB] dark:bg-[#121216] text-[#111827] dark:text-zinc-100 p-4">
        <div className="w-full max-w-sm rounded-2xl border border-[#EAECF0] dark:border-[#2A2A32] bg-white dark:bg-[#1A1A20] shadow-2xl p-6 text-center space-y-4">
          <div className="w-11 h-11 rounded-xl bg-[#EC4899] text-white font-bold text-lg flex items-center justify-center mx-auto">
            R
          </div>
          <div>
            <h1 className="text-lg font-bold">Signed out of Fireflies Clone</h1>
            <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
              Educational demo session ended. Continue as the default demo user to explore the
              workspace.
            </p>
          </div>
          <button
            type="button"
            onClick={handleDemoSignIn}
            className="w-full py-2.5 px-4 rounded-xl bg-[#6E4AFF] hover:bg-[#5B45F8] text-white text-sm font-semibold transition"
          >
            Continue as Demo User (Richa Kadian)
          </button>
        </div>
      </div>
    );
  }

  const labelCls = compactRail ? "hidden" : "hidden md:inline";
  const storagePct = Math.min(100, Math.round((storageMinutes / 400) * 100));

  return (
    <div className="h-screen overflow-hidden flex bg-[#F9FAFB] dark:bg-[#121216] text-[#111827] dark:text-zinc-100">
      {/* Fireflies Left Sidebar (Desktop/Tablet) */}
      <aside
        className={`${compactRail ? "w-14" : "w-14 md:w-52"
          } hidden md:flex shrink-0 border-r border-[#EAECF0] dark:border-[#24242C] bg-white dark:bg-[#0F0F13] flex-col transition-all duration-150 relative z-40`}
      >
        {/* Top Interactive User Profile (Single profile section — no bottom duplicate) */}
        <div
          ref={profileRef}
          className="h-14 px-2.5 flex items-center border-b border-[#EAECF0] dark:border-[#24242C] relative"
        >
          <button
            type="button"
            onClick={() => setProfileMenuOpen((o) => !o)}
            aria-expanded={profileMenuOpen}
            aria-haspopup="menu"
            aria-label="Open user profile menu"
            title="Richa Kadian — Account Menu"
            className="w-full flex items-center gap-2.5 p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-[#1E1E26] transition text-left min-w-0"
          >
            <div className="w-7 h-7 rounded-md bg-[#EC4899] text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-2xs">
              R
            </div>
            {!compactRail && (
              <div className="hidden md:flex items-center justify-between gap-1 flex-1 min-w-0">
                <span className="font-semibold text-sm text-[#111827] dark:text-white truncate">
                  Richa Kadian
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform ${profileMenuOpen ? "rotate-180" : ""
                    }`}
                />
              </div>
            )}
          </button>

          {/* Fireflies Account Dropdown (Fixed positioning so never clipped by sidebar) */}
          {profileMenuOpen && (
            <div
              role="menu"
              className="fixed left-3 top-14 w-64 rounded-xl border border-[#EAECF0] dark:border-[#2A2A32] bg-white dark:bg-[#1A1A20] shadow-2xl p-3.5 z-50 space-y-3 text-xs"
            >
              <div>
                <p className="font-semibold text-sm text-[#111827] dark:text-white">
                  Hi Richa Kadian
                </p>
                <p className="text-[11px] text-slate-500 dark:text-zinc-400">richa@acme.io</p>
              </div>

              <div className="p-2.5 rounded-lg bg-[#F9FAFB] dark:bg-[#121216] border border-[#EAECF0] dark:border-[#2A2A32] space-y-2">
                <div className="flex items-center justify-between font-medium">
                  <span>Free (Demo)</span>
                  <span className="text-slate-400">{meetingsCount} meetings</span>
                </div>
                <div className="h-1.5 rounded-full bg-emerald-500/20 overflow-hidden">
                  <div className="h-full w-3/4 bg-emerald-500 rounded-full" />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setProfileMenuOpen(false);
                    toast("Demo workspace — upgrade billing is mocked.", "info");
                  }}
                  className="w-full py-1.5 rounded-md bg-emerald-950/60 border border-emerald-700/50 text-emerald-400 font-semibold flex items-center justify-center gap-1.5 hover:bg-emerald-900/60 transition"
                >
                  <Zap className="w-3.5 h-3.5" />
                  Upgrade
                </button>
              </div>

              <div className="p-2.5 rounded-lg bg-[#F9FAFB] dark:bg-[#121216] border border-[#EAECF0] dark:border-[#2A2A32] space-y-1.5">
                <div className="flex items-center justify-between font-medium">
                  <span>Storage (Local Demo)</span>
                  <span className="text-slate-400">{storageMinutes} / 400 mins</span>
                </div>
                <div className="h-1.5 rounded-full bg-slate-200 dark:bg-[#24242C] overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 rounded-full"
                    style={{ width: `${Math.max(storagePct, 4)}%` }}
                  />
                </div>
              </div>

              <div className="space-y-0.5 pt-1 border-t border-[#EAECF0] dark:border-[#2A2A32]">
                <Link
                  href={`/profile?from=${encodeURIComponent(pathname || "/")}`}
                  role="menuitem"
                  onClick={() => setProfileMenuOpen(false)}
                  className="flex items-center gap-2 px-2 py-1.5 rounded-md hover:bg-slate-100 dark:hover:bg-[#24242C]"
                >
                  <User className="w-3.5 h-3.5 text-slate-400" />
                  Profile
                </Link>
                <Link
                  href="/settings"
                  role="menuitem"
                  onClick={() => setProfileMenuOpen(false)}
                  className="block px-2 py-1.5 rounded-md hover:bg-slate-100 dark:hover:bg-[#24242C]"
                >
                  Settings
                </Link>
                <Link
                  href="/integrations"
                  role="menuitem"
                  onClick={() => setProfileMenuOpen(false)}
                  className="block px-2 py-1.5 rounded-md hover:bg-slate-100 dark:hover:bg-[#24242C]"
                >
                  Integrations
                </Link>
                <button
                  type="button"
                  role="menuitem"
                  onClick={toggleDark}
                  className="w-full flex items-center justify-between px-2 py-1.5 rounded-md hover:bg-slate-100 dark:hover:bg-[#24242C]"
                >
                  <span className="flex items-center gap-1.5">
                    Theme
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#F1EFFD] dark:bg-[#23203A] text-[#5B45F8] dark:text-[#9F8CFF] font-semibold">
                      BETA
                    </span>
                  </span>
                  <span className="text-slate-400">{dark ? "Dark" : "Light"}</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Logout
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Primary Navigation */}
        <nav className="p-2 space-y-0.5 flex-1">
          <Link
            href="/home"
            title="Home"
            className={`flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] font-medium transition ${pathname === "/home"
              ? "bg-[#F1EFFD] dark:bg-[#23203A] text-[#5B45F8] dark:text-[#9F8CFF]"
              : "text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-[#1E1E26]"
              }`}
          >
            <Home className="w-4 h-4 shrink-0" />
            <span className={labelCls}>Home</span>
          </Link>

          <Link
            href="/"
            title="Meetings"
            className={`flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] font-medium transition ${pathname === "/" || pathname.startsWith("/meetings")
              ? "bg-[#F1EFFD] dark:bg-[#23203A] text-[#5B45F8] dark:text-[#9F8CFF]"
              : "text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-[#1E1E26]"
              }`}
          >
            <Video className="w-4 h-4 shrink-0" />
            <span className={labelCls}>Meetings</span>
          </Link>

          <Link
            href="/calendar"
            title="Scheduler & Calendar"
            className={`flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] font-medium transition ${pathname.startsWith("/calendar")
              ? "bg-[#F1EFFD] dark:bg-[#23203A] text-[#5B45F8] dark:text-[#9F8CFF]"
              : "text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-[#1E1E26]"
              }`}
          >
            <CalendarPlus className="w-4 h-4 shrink-0" />
            <span className={labelCls}>Scheduler</span>
          </Link>

          <Link
            href="/ai-skills"
            title="AI Skills & AskFred"
            className={`flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] font-medium transition ${pathname.startsWith("/ai-skills")
              ? "bg-[#F1EFFD] dark:bg-[#23203A] text-[#5B45F8] dark:text-[#9F8CFF]"
              : "text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-[#1E1E26]"
              }`}
          >
            <Sparkles className="w-4 h-4 shrink-0 text-[#5B45F8] dark:text-[#7B5CFA]" />
            <span className={labelCls}>AI Skills</span>
          </Link>

          <Link
            href="/analytics"
            title="Analytics"
            className={`flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] font-medium transition ${pathname.startsWith("/analytics")
              ? "bg-[#F1EFFD] dark:bg-[#23203A] text-[#5B45F8] dark:text-[#9F8CFF]"
              : "text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-[#1E1E26]"
              }`}
          >
            <BarChart3 className="w-4 h-4 shrink-0" />
            <span className={labelCls}>Analytics</span>
          </Link>

          <Link
            href="/voice-agents"
            title="Voice Agents"
            className={`flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] font-medium transition ${pathname.startsWith("/voice-agents")
              ? "bg-[#F1EFFD] dark:bg-[#23203A] text-[#5B45F8] dark:text-[#9F8CFF]"
              : "text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-[#1E1E26]"
              }`}
          >
            <Bot className="w-4 h-4 shrink-0" />
            <span className={labelCls}>Voice Agents</span>
          </Link>

          <Link
            href="/uploads"
            title="Uploads"
            className={`flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] font-medium transition ${pathname.startsWith("/uploads")
              ? "bg-[#F1EFFD] dark:bg-[#23203A] text-[#5B45F8] dark:text-[#9F8CFF]"
              : "text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-[#1E1E26]"
              }`}
          >
            <Upload className="w-4 h-4 shrink-0" />
            <span className={labelCls}>Uploads</span>
          </Link>

          <button
            type="button"
            onClick={() => toast("Demo workspace — upgrade billing is mocked.", "info")}
            title="Upgrade"
            className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] font-medium text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-[#1E1E26] transition relative"
          >
            <Zap className="w-4 h-4 shrink-0" />
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 absolute top-2 left-6" />
            <span className={labelCls}>Upgrade</span>
          </button>
        </nav>

        {/* Bottom Navigation: Invite, Integrations, Settings, Feedback Smiley (NO duplicate profile) */}
        <div className="p-2 space-y-0.5 border-t border-[#EAECF0] dark:border-[#24242C]">
          <button
            type="button"
            onClick={() => setInviteOpen(true)}
            title="Invite"
            className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] font-medium text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-[#1E1E26] transition"
          >
            <UserPlus className="w-4 h-4 shrink-0" />
            <span className={labelCls}>Invite</span>
          </button>

          <Link
            href="/integrations"
            title="Integrations"
            className={`flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] font-medium transition ${pathname.startsWith("/integrations")
              ? "bg-[#F1EFFD] dark:bg-[#23203A] text-[#5B45F8] dark:text-[#9F8CFF]"
              : "text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-[#1E1E26]"
              }`}
          >
            <Layers className="w-4 h-4 shrink-0" />
            <span className={labelCls}>Integrations</span>
          </Link>

          <Link
            href="/settings"
            title="Settings"
            className={`flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] font-medium transition ${pathname.startsWith("/settings")
              ? "bg-[#F1EFFD] dark:bg-[#23203A] text-[#5B45F8] dark:text-[#9F8CFF]"
              : "text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-[#1E1E26]"
              }`}
          >
            <Settings className="w-4 h-4 shrink-0" />
            <span className={labelCls}>Settings</span>
          </Link>

          <button
            type="button"
            onClick={() => setFeedbackOpen(true)}
            title="Feedback"
            aria-label="Feedback"
            className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] font-medium transition ${feedbackOpen
              ? "bg-[#F1EFFD] dark:bg-[#23203A] text-[#5B45F8] dark:text-[#9F8CFF]"
              : "text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-[#1E1E26]"
              }`}
          >
            <Smile className="w-4 h-4 shrink-0" />
            <span className={labelCls}>Feedback</span>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Navbar matching app.fireflies.ai */}
        <header
          className={`${hideMobileHeader ? "hidden md:flex" : "flex"
            } h-14 px-3 md:px-5 border-b border-[#EAECF0] dark:border-[#24242C] bg-white dark:bg-[#141418] items-center justify-between gap-2 md:gap-4 sticky top-0 z-30`}
        >
          <div className={`flex items-center gap-2 min-w-0 shrink-0 ${headerRight ? "hidden sm:flex" : ""}`}>
            <span className="text-sm font-semibold text-[#111827] dark:text-white truncate max-w-[120px] sm:max-w-xs">
              {pageTitle || "Meetings"}
            </span>
          </div>

          {/* Center Global Search Bar with Ctrl + K */}
          <div ref={searchRef} className="relative flex-1 max-w-md min-w-0">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              ref={searchInputRef}
              type="text"
              value={globalQuery}
              onFocus={() => setSearchFocused(true)}
              onChange={(e) => {
                const val = e.target.value;
                setGlobalQuery(val);
                if (val.trim().length < 2) setGlobalHits([]);
              }}
              placeholder="Search by title or keyword"
              className="w-full pl-8 pr-8 sm:pr-16 py-1.5 rounded-lg border border-[#E5E7EB] dark:border-[#2A2A32] bg-[#F9FAFB] dark:bg-[#1A1A20] text-xs focus:outline-none focus:ring-2 focus:ring-[#6E4AFF]"
            />
            {globalQuery ? (
              <button
                onClick={() => {
                  setGlobalQuery("");
                  setGlobalHits([]);
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            ) : (
              <span className="hidden sm:inline-block absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] font-medium text-slate-400 px-1.5 py-0.5 rounded border border-slate-200 dark:border-[#2A2A32] bg-white dark:bg-[#141418]">
                Ctrl + K
              </span>
            )}

            {searchFocused && globalQuery.trim().length >= 2 && (
              <div className="absolute left-0 right-0 mt-1.5 rounded-xl border border-[#EAECF0] dark:border-[#2A2A32] bg-white dark:bg-[#1A1A20] shadow-xl max-h-80 overflow-y-auto z-50">
                {globalHits.length === 0 ? (
                  <div className="p-4 text-xs text-slate-500 text-center">
                    No transcript matches found for &ldquo;{globalQuery}&rdquo;
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-[#24242C]">
                    {globalHits.map((hit) => (
                      <button
                        key={hit.segment_id}
                        onClick={() => {
                          setSearchFocused(false);
                          router.push(`/meetings/${hit.meeting_id}?t=${Math.floor(hit.start_time)}`);
                        }}
                        className="w-full text-left px-4 py-2.5 hover:bg-[#F1EFFD]/70 dark:hover:bg-[#23203A] transition"
                      >
                        <div className="flex items-center justify-between text-xs font-semibold text-[#5B45F8] dark:text-[#9F8CFF]">
                          <span className="truncate">{hit.meeting_title}</span>
                          <span className="font-mono text-[11px] text-slate-400 shrink-0 ml-2">
                            {formatTimestamp(hit.start_time)}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 dark:text-zinc-300 mt-0.5 line-clamp-2">
                          <span className="font-medium text-slate-800 dark:text-white">
                            {hit.speaker_name}:
                          </span>{" "}
                          {hit.text}
                        </p>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right Action Controls */}
          <div className="flex items-center gap-1.5 md:gap-2 shrink-0">
            {headerRight}

            <button
              onClick={() => setInviteOpen(true)}
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E5E7EB] dark:border-[#2A2A32] text-xs font-medium text-[#5B45F8] dark:text-[#9F8CFF] hover:bg-slate-50 dark:hover:bg-[#1E1E26] transition"
            >
              <UserPlus className="w-3.5 h-3.5" />
              Invite
            </button>

            <div ref={captureMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setCaptureMenuOpen((o) => !o)}
                aria-expanded={captureMenuOpen}
                aria-haspopup="menu"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#6E4AFF] hover:bg-[#5B45F8] text-white text-xs font-semibold shadow-2xs transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Capture</span>
              </button>

              {captureMenuOpen && (
                <div
                  role="menu"
                  aria-label="Capture options"
                  className="absolute right-0 mt-2 w-56 rounded-xl border border-[#EAECF0] dark:border-[#2E2E38] bg-white dark:bg-[#1E1E24] shadow-2xl p-1.5 z-50 space-y-0.5"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setCaptureMenuOpen(false);
                      setCaptureTab("live");
                      setCreateOpen(true);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium text-[#111827] dark:text-zinc-100 hover:bg-slate-100 dark:hover:bg-[#2A2A34] transition text-left"
                  >
                    <Video className="w-4 h-4 text-slate-500 dark:text-zinc-400 shrink-0" />
                    <span>Add to live meeting</span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setCaptureMenuOpen(false);
                      router.push("/calendar?schedule=1");
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium text-[#111827] dark:text-zinc-100 hover:bg-slate-100 dark:hover:bg-[#2A2A34] transition text-left"
                  >
                    <Calendar className="w-4 h-4 text-slate-500 dark:text-zinc-400 shrink-0" />
                    <span>Schedule new meeting</span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setCaptureMenuOpen(false);
                      setCaptureTab("media");
                      setCreateOpen(true);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium text-[#111827] dark:text-zinc-100 hover:bg-slate-100 dark:hover:bg-[#2A2A34] transition text-left"
                  >
                    <Upload className="w-4 h-4 text-slate-500 dark:text-zinc-400 shrink-0" />
                    <span>Upload audio or video</span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setCaptureMenuOpen(false);
                      setCaptureTab("record");
                      setCreateOpen(true);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium text-[#111827] dark:text-zinc-100 hover:bg-slate-100 dark:hover:bg-[#2A2A34] transition text-left"
                  >
                    <Mic className="w-4 h-4 text-slate-500 dark:text-zinc-400 shrink-0" />
                    <span>Start recording</span>
                  </button>
                </div>
              )}
            </div>

            <button
              onClick={toggleDark}
              className="p-1.5 rounded-lg text-slate-500 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-[#1E1E26] transition"
              title={dark ? "Switch to Light Mode" : "Switch to Dark Mode"}
              aria-label="Toggle theme"
            >
              {dark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            </button>

            <NotificationsControl />
          </div>
        </header>

        <main
          className={`flex-1 min-h-0 flex flex-col overflow-hidden ${hideMobileNav ? "" : "pb-16 md:pb-0"
            }`}
        >
          {children}
        </main>
      </div>

      {/* Dedicated Mobile Bottom Navigation (5 items matching Fireflies mobile app) */}
      {!hideMobileNav && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white dark:bg-[#141418] border-t border-[#EAECF0] dark:border-[#24242C] px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] flex items-center justify-around"
        >
          <Link
            href="/home"
            aria-label="Home"
            className={`flex flex-col items-center justify-center w-12 h-10 rounded-xl transition ${pathname === "/home"
              ? "bg-[#F1EFFD] dark:bg-[#23203A] text-[#6E4AFF] dark:text-[#9F8CFF]"
              : "text-slate-500 dark:text-zinc-400"
              }`}
          >
            <Home className="w-5 h-5" />
          </Link>

          <Link
            href="/"
            aria-label="Notebook"
            className={`flex flex-col items-center justify-center w-12 h-10 rounded-xl transition ${pathname === "/" || pathname.startsWith("/meetings")
              ? "bg-[#F1EFFD] dark:bg-[#23203A] text-[#6E4AFF] dark:text-[#9F8CFF]"
              : "text-slate-500 dark:text-zinc-400"
              }`}
          >
            <BookOpen className="w-5 h-5" />
          </Link>

          <button
            type="button"
            onClick={() => setCaptureSheetOpen(true)}
            aria-label="Capture"
            className="w-12 h-10 rounded-xl bg-[#6E4AFF] hover:bg-[#5B45F8] text-white flex items-center justify-center shadow-md shadow-[#6E4AFF]/25 transition active:scale-95"
          >
            <Mic className="w-5 h-5" />
          </button>

          <Link
            href="/calendar"
            aria-label="Calendar"
            className={`flex flex-col items-center justify-center w-12 h-10 rounded-xl transition ${pathname.startsWith("/calendar")
              ? "bg-[#F1EFFD] dark:bg-[#23203A] text-[#6E4AFF] dark:text-[#9F8CFF]"
              : "text-slate-500 dark:text-zinc-400"
              }`}
          >
            <Calendar className="w-5 h-5" />
          </Link>

          <Link
            href="/analytics"
            aria-label="Analytics"
            className={`flex flex-col items-center justify-center w-12 h-10 rounded-xl transition ${pathname.startsWith("/analytics")
              ? "bg-[#F1EFFD] dark:bg-[#23203A] text-[#6E4AFF] dark:text-[#9F8CFF]"
              : "text-slate-500 dark:text-zinc-400"
              }`}
          >
            <BarChart3 className="w-5 h-5" />
          </Link>
        </nav>
      )}

      <CaptureSheet
        open={captureSheetOpen}
        onClose={() => setCaptureSheetOpen(false)}
        onSelectCaptureTab={(selectedTab) => {
          setCaptureSheetOpen(false);
          setCaptureTab(selectedTab);
          setCreateOpen(true);
        }}
        onScheduleMeeting={() => {
          setCaptureSheetOpen(false);
          router.push("/calendar?schedule=1");
        }}
      />

      <CreateMeetingModal
        open={createOpen}
        initialTab={captureTab}
        onClose={() => setCreateOpen(false)}
        onCreated={handleCreated}
      />

      <FeedbackModal open={feedbackOpen} onClose={() => setFeedbackOpen(false)} />

      {/* Invite Teammates Modal */}
      {inviteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#1A1A20] border border-[#EAECF0] dark:border-[#2A2A32] shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold">Invite your teammates</h3>
              <button
                onClick={() => setInviteOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-[#24242C]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-800 dark:text-emerald-200">
              <Gift className="w-4 h-4 shrink-0 text-emerald-500" />
              <span>Team sharing &amp; invites are Coming Soon in this demo workspace.</span>
            </div>

            <input
              type="text"
              value={inviteEmails}
              onChange={(e) => setInviteEmails(e.target.value)}
              placeholder="Emails separated by comma or tab"
              className="w-full px-3.5 py-2 rounded-lg border border-[#E5E7EB] dark:border-[#2A2A32] bg-[#F9FAFB] dark:bg-[#121216] text-xs focus:outline-none focus:ring-2 focus:ring-[#6E4AFF]"
            />

            <div className="flex justify-end">
              <button
                onClick={() => {
                  toast("Team invites are Coming Soon!", "info");
                  setInviteEmails("");
                  setInviteOpen(false);
                }}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#6E4AFF] hover:bg-[#5B45F8] text-white"
              >
                Send Invite
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
