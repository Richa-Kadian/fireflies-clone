"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Bot,
  Calendar,
  CalendarPlus,
  ChevronDown,
  Gift,
  Globe,
  Home,
  Layers,
  LogOut,
  Mic,
  Monitor,
  Moon,
  Plus,
  Search,
  Settings,
  Smartphone,
  Smile,
  Sparkles,
  Sun,
  Upload,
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
  homeHeader?: boolean;
  pageTitle?: string;
  headerRight?: React.ReactNode;
  hideMobileHeader?: boolean;
  hideMobileNav?: boolean;
}

export default function AppShell({
  children,
  onMeetingCreated,
  compactRail = false,
  homeHeader = false,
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
  const [homeSearchOpen, setHomeSearchOpen] = useState(false);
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
    <div className="h-screen overflow-hidden flex bg-[#F9FAFB] dark:bg-[#111114] text-[#111827] dark:text-zinc-100">
      {/* Fireflies Left Sidebar (Desktop/Split-Desktop) */}
      <aside
        className={`${compactRail ? "w-14" : "w-14 md:w-52"
          } hidden sm:flex shrink-0 border-r border-[#EAECF0] dark:border-[#222227] bg-white dark:bg-[#0D0D10] flex-col transition-all duration-150 relative z-40`}
      >
        {/* Top Interactive User Profile (Single profile section — no bottom duplicate) */}
        <div
          ref={profileRef}
          className={`h-14 ${compactRail ? "px-2 justify-center" : "px-2.5"} flex items-center relative`}
        >
          <button
            type="button"
            onClick={() => setProfileMenuOpen((o) => !o)}
            aria-expanded={profileMenuOpen}
            aria-haspopup="menu"
            aria-label="Open user profile menu"
            title="Richa Kadian — Account Menu"
            className={`${compactRail ? "p-0.5 justify-center" : "w-full gap-2.5 p-1"} flex items-center rounded-lg hover:bg-slate-100 dark:hover:bg-[#1C1C21] transition text-left min-w-0`}
          >
            <div className="p-[1px] rounded-[7px] bg-gradient-to-br from-[#A855F7]/75 via-[#EC4899]/75 to-[#F59E0B]/75 shadow-[0_0_6px_rgba(168,85,247,0.22)] shrink-0">
              <div className="w-7 h-7 rounded-[6px] bg-[#3B1D2A] text-white font-semibold text-xs flex items-center justify-center">
                R
              </div>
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

          {/* Fireflies Two-Column Account Panel (Opaque charcoal surface, fits viewport) */}
          {profileMenuOpen && (
            <div
              role="menu"
              aria-label="Account menu"
              className="fixed left-3 top-14 w-[min(94vw,660px)] max-h-[calc(100vh-4.5rem)] overflow-y-auto rounded-xl border border-[#EAECF0] dark:border-[#27272C] bg-white dark:bg-[#161619] shadow-2xl z-50 grid grid-cols-1 sm:grid-cols-[248px_1fr] text-xs"
            >
              {/* Left Column: Greeting, Credits, Storage, Account Actions */}
              <div className="p-4 border-b sm:border-b-0 sm:border-r border-[#EAECF0] dark:border-[#27272C] flex flex-col justify-between space-y-3 bg-white dark:bg-[#161619]">
                <div className="space-y-3">
                  <div>
                    <p className="font-semibold text-[15px] text-[#111827] dark:text-white">
                      Hi Richa Kadian
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5">
                      richa@acme.io (Demo Workspace)
                    </p>
                  </div>

                  {/* Free Meeting Credits (separate from stored meeting count) */}
                  <div className="pt-2 border-t border-[#EAECF0] dark:border-[#27272C] space-y-2">
                    <div className="flex items-center justify-between font-medium text-[#111827] dark:text-zinc-100">
                      <span>Free</span>
                      <span className="text-[11px] text-slate-400">{meetingsCount} saved</span>
                    </div>
                    <div className="h-1 rounded-full bg-emerald-500/20 overflow-hidden">
                      <div className="h-full w-full bg-emerald-500 rounded-full" />
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                      3 left / 3 free demo credits
                    </p>
                    <Link
                      href="/upgrade"
                      onClick={() => setProfileMenuOpen(false)}
                      className="w-full py-2 rounded-lg bg-emerald-50 dark:bg-[#193B24] border border-emerald-600/30 dark:border-emerald-700/40 text-emerald-700 dark:text-[#4ADE80] font-semibold flex items-center justify-center gap-1.5 hover:bg-emerald-100 dark:hover:bg-[#1F4A2D] transition"
                    >
                      <Zap className="w-3.5 h-3.5" />
                      Upgrade
                    </Link>
                  </div>

                  {/* Storage Usage (calculated from local meetings) */}
                  <div className="pt-2 border-t border-[#EAECF0] dark:border-[#27272C] space-y-1.5">
                    <div className="flex items-center justify-between font-medium text-[#111827] dark:text-zinc-100">
                      <span>Storage</span>
                    </div>
                    <div className="h-1 rounded-full bg-slate-200 dark:bg-[#27272C] overflow-hidden">
                      <div
                        className="h-full bg-emerald-500 rounded-full"
                        style={{ width: `${Math.max(storagePct, 3)}%` }}
                      />
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                      {storageMinutes} / 400 mins (Local Demo)
                    </p>
                  </div>

                  <div className="pt-2 border-t border-[#EAECF0] dark:border-[#27272C]">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        setInviteOpen(true);
                      }}
                      className="w-full text-left px-2 py-1.5 rounded-md font-medium text-[#111827] dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-[#222227] transition"
                    >
                      Refer and earn $5
                    </button>
                  </div>

                  <div className="pt-2 border-t border-[#EAECF0] dark:border-[#27272C] space-y-0.5">
                    <Link
                      href="/"
                      role="menuitem"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        toast("Opened Meetings Notebook & Soundbites.", "info");
                      }}
                      className="block px-2 py-1.5 rounded-md text-[#111827] dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-[#222227] transition"
                    >
                      Playlist
                    </Link>
                    <Link
                      href="/settings"
                      role="menuitem"
                      onClick={() => setProfileMenuOpen(false)}
                      className="block px-2 py-1.5 rounded-md text-[#111827] dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-[#222227] transition"
                    >
                      Settings
                    </Link>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        toast("Team workspace management is a demo placeholder.", "info");
                      }}
                      className="w-full text-left px-2 py-1.5 rounded-md text-[#111827] dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-[#222227] transition"
                    >
                      My team
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        router.push("/settings");
                      }}
                      className="w-full text-left px-2 py-1.5 rounded-md text-[#111827] dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-[#222227] transition"
                    >
                      Manage web logins
                    </button>
                    <Link
                      href="/bots"
                      role="menuitem"
                      onClick={() => setProfileMenuOpen(false)}
                      className="block px-2 py-1.5 rounded-md text-[#111827] dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-[#222227] transition"
                    >
                      Platform rules
                    </Link>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={toggleDark}
                      className="w-full flex items-center justify-between px-2 py-1.5 rounded-md text-[#111827] dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-[#222227] transition"
                    >
                      <span className="flex items-center gap-1.5">
                        Theme
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#F1EFFD] dark:bg-[#252038] text-[#5B45F8] dark:text-[#9F8CFF] font-semibold">
                          BETA
                        </span>
                      </span>
                      <span className="text-slate-400">{dark ? "Dark" : "Light"}</span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Logout
                    </button>
                  </div>
                </div>
              </div>

              {/* Right Column: Desktop App, Mobile App, Chrome Extension, Fireflies Scheduler */}
              <div className="p-4 space-y-2.5 bg-[#F9FAFB] dark:bg-[#141417]">
                <div className="rounded-xl border border-[#EAECF0] dark:border-[#27272C] bg-white dark:bg-[#1B1B1F] p-3.5 space-y-2">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[#111827] dark:text-white">
                    <Monitor className="w-4 h-4 text-sky-400" />
                    <span>Desktop App</span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-zinc-400 leading-relaxed">
                    Record meetings without a bot and dictate anywhere with Fireflies Talk.
                  </p>
                  <div className="flex items-center gap-2 pt-0.5">
                    <button
                      type="button"
                      onClick={() => toast("Desktop App (Windows) download is a demo placeholder.", "info")}
                      className="px-2.5 py-1.5 rounded-lg border border-[#EAECF0] dark:border-[#2C2C33] bg-[#F9FAFB] dark:bg-[#222227] text-[11px] font-medium hover:border-[#6E4AFF] transition"
                    >
                      Windows
                    </button>
                    <button
                      type="button"
                      onClick={() => toast("Desktop App (macOS) download is a demo placeholder.", "info")}
                      className="px-2.5 py-1.5 rounded-lg border border-[#EAECF0] dark:border-[#2C2C33] bg-[#F9FAFB] dark:bg-[#222227] text-[11px] font-medium hover:border-[#6E4AFF] transition"
                    >
                      macOS
                    </button>
                  </div>
                </div>

                <div className="rounded-xl border border-[#EAECF0] dark:border-[#27272C] bg-white dark:bg-[#1B1B1F] p-3.5 space-y-2">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[#111827] dark:text-white">
                    <Smartphone className="w-4 h-4 text-rose-400" />
                    <span>Mobile App</span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-zinc-400 leading-relaxed">
                    Transcribe and summarize in-person conversations with mobile app.
                  </p>
                  <div className="flex items-center gap-2 pt-0.5">
                    <button
                      type="button"
                      onClick={() => toast("iOS App Store link is a demo placeholder.", "info")}
                      className="px-2.5 py-1.5 rounded-lg border border-[#EAECF0] dark:border-[#2C2C33] bg-[#F9FAFB] dark:bg-[#222227] text-[11px] font-medium hover:border-[#6E4AFF] transition"
                    >
                      App Store
                    </button>
                    <button
                      type="button"
                      onClick={() => toast("Google Play link is a demo placeholder.", "info")}
                      className="px-2.5 py-1.5 rounded-lg border border-[#EAECF0] dark:border-[#2C2C33] bg-[#F9FAFB] dark:bg-[#222227] text-[11px] font-medium hover:border-[#6E4AFF] transition"
                    >
                      Google Play
                    </button>
                  </div>
                </div>

                <div className="rounded-xl border border-[#EAECF0] dark:border-[#27272C] bg-white dark:bg-[#1B1B1F] p-3.5 space-y-2">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[#111827] dark:text-white">
                    <Globe className="w-4 h-4 text-amber-400" />
                    <span>Chrome Extension</span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-zinc-400 leading-relaxed">
                    Record and transcribe Google Meet calls without Fireflies notetaker bot.
                  </p>
                  <button
                    type="button"
                    onClick={() => toast("Chrome Extension install is a demo placeholder.", "info")}
                    className="px-3 py-1.5 rounded-lg border border-[#EAECF0] dark:border-[#2C2C33] bg-[#F9FAFB] dark:bg-[#222227] text-[11px] font-medium hover:border-[#6E4AFF] transition"
                  >
                    Install
                  </button>
                </div>

                <Link
                  href="/calendar"
                  onClick={() => setProfileMenuOpen(false)}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#6E4AFF]/30 bg-[#F1EFFD]/70 dark:bg-[#211B33] p-3.5 hover:border-[#6E4AFF] transition"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-[#6E4AFF]/20 text-[#6E4AFF] dark:text-[#9F8CFF] flex items-center justify-center shrink-0">
                      <CalendarPlus className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#111827] dark:text-white truncate">
                        Fireflies Scheduler
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-zinc-400 truncate">
                        Claim your free booking link
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* Primary Navigation */}
        <nav className="p-2 space-y-0.5 flex-1">
          <Link
            href="/home"
            title="Home"
            className={`flex items-center ${compactRail ? "justify-center px-0" : "gap-2.5 px-2.5"} py-2 rounded-lg text-[13px] font-medium transition ${pathname === "/home"
              ? "bg-slate-100 dark:bg-[#222227] text-[#111827] dark:text-white border border-[#E5E7EB] dark:border-[#2E2E35]"
              : "text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-[#1C1C21]"
              }`}
          >
            <Home className="w-4 h-4 shrink-0" />
            <span className={labelCls}>Home</span>
          </Link>

          <Link
            href="/"
            title="Meetings"
            className={`flex items-center ${compactRail ? "justify-center px-0" : "gap-2.5 px-2.5"} py-2 rounded-lg text-[13px] font-medium transition ${pathname === "/" || pathname.startsWith("/meetings")
              ? "bg-[#F1EFFD] dark:bg-[#23203A] text-[#5B45F8] dark:text-[#9F8CFF]"
              : "text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-[#1E1E26]"
              }`}
          >
            <Video className="w-4 h-4 shrink-0" />
            <span className={labelCls}>Meetings</span>
          </Link>

          <Link
            href="/bots"
            title="Bots"
            className={`flex items-center ${compactRail ? "justify-center px-0" : "gap-2.5 px-2.5"} py-2 rounded-lg text-[13px] font-medium transition ${pathname.startsWith("/bots")
              ? "bg-[#F1EFFD] dark:bg-[#23203A] text-[#5B45F8] dark:text-[#9F8CFF]"
              : "text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-[#1E1E26]"
              }`}
          >
            <Bot className="w-4 h-4 shrink-0" />
            <span className={labelCls}>Bots</span>
          </Link>

          <Link
            href="/calendar"
            title="Scheduler & Calendar"
            className={`flex items-center ${compactRail ? "justify-center px-0" : "gap-2.5 px-2.5"} py-2 rounded-lg text-[13px] font-medium transition ${pathname.startsWith("/calendar")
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
            className={`flex items-center ${compactRail ? "justify-center px-0" : "gap-2.5 px-2.5"} py-2 rounded-lg text-[13px] font-medium transition ${pathname.startsWith("/ai-skills")
              ? "bg-[#F1EFFD] dark:bg-[#23203A] text-[#5B45F8] dark:text-[#9F8CFF]"
              : "text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-[#1E1E26]"
              }`}
          >
            <Sparkles className="w-4 h-4 shrink-0" />
            <span className={labelCls}>AI Skills</span>
          </Link>

          <div className="h-px bg-[#EAECF0] dark:bg-[#24242C] my-1.5 mx-1.5" />

          <Link
            href="/analytics"
            title="Analytics"
            className={`flex items-center ${compactRail ? "justify-center px-0" : "gap-2.5 px-2.5"} py-2 rounded-lg text-[13px] font-medium transition ${pathname.startsWith("/analytics")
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
            className={`flex items-center ${compactRail ? "justify-center px-0" : "gap-2.5 px-2.5"} py-2 rounded-lg text-[13px] font-medium transition ${pathname.startsWith("/voice-agents")
              ? "bg-[#F1EFFD] dark:bg-[#23203A] text-[#5B45F8] dark:text-[#9F8CFF]"
              : "text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-[#1E1E26]"
              }`}
          >
            <Bot className="w-4 h-4 shrink-0" />
            <span className={labelCls}>Voice Agents</span>
          </Link>

          <div className="h-px bg-[#EAECF0] dark:bg-[#24242C] my-1.5 mx-1.5" />

          <Link
            href="/upgrade"
            title="Upgrade"
            className={`w-full flex items-center ${compactRail ? "justify-center px-0" : "gap-2.5 px-2.5"} py-2 rounded-lg text-[13px] font-medium transition relative ${
              pathname.startsWith("/upgrade")
                ? "bg-[#F1EFFD] dark:bg-[#23203A] text-[#5B45F8] dark:text-[#9F8CFF]"
                : "text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-[#1E1E26]"
            }`}
          >
            <Zap className="w-4 h-4 shrink-0" />
            <span className={`w-1.5 h-1.5 rounded-full bg-emerald-500 absolute top-2 ${compactRail ? "right-2.5" : "left-6"}`} />
            <span className={labelCls}>Upgrade</span>
          </Link>
        </nav>

        {/* Bottom Navigation: Invite, Uploads, Integrations, Settings, Feedback Smiley (NO duplicate profile) */}
        <div className="p-2 space-y-0.5">
          <button
            type="button"
            onClick={() => setInviteOpen(true)}
            title="Invite"
            className={`w-full flex items-center ${compactRail ? "justify-center px-0" : "gap-2.5 px-2.5"} py-2 rounded-lg text-[13px] font-medium text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-[#1E1E26] transition`}
          >
            <UserPlus className="w-4 h-4 shrink-0" />
            <span className={labelCls}>Invite</span>
          </button>

          <Link
            href="/uploads"
            title="Uploads"
            className={`flex items-center ${compactRail ? "justify-center px-0" : "gap-2.5 px-2.5"} py-2 rounded-lg text-[13px] font-medium transition ${pathname.startsWith("/uploads")
              ? "bg-[#F1EFFD] dark:bg-[#23203A] text-[#5B45F8] dark:text-[#9F8CFF]"
              : "text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-[#1E1E26]"
              }`}
          >
            <Upload className="w-4 h-4 shrink-0" />
            <span className={labelCls}>Uploads</span>
          </Link>

          <Link
            href="/integrations"
            title="Integrations"
            className={`flex items-center ${compactRail ? "justify-center px-0" : "gap-2.5 px-2.5"} py-2 rounded-lg text-[13px] font-medium transition ${pathname.startsWith("/integrations")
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
            className={`flex items-center ${compactRail ? "justify-center px-0" : "gap-2.5 px-2.5"} py-2 rounded-lg text-[13px] font-medium transition ${pathname.startsWith("/settings")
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
            className={`w-full flex items-center ${compactRail ? "justify-center px-0" : "gap-2.5 px-2.5"} py-2 rounded-lg text-[13px] font-medium transition ${feedbackOpen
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
          className={`${hideMobileHeader ? "hidden sm:flex" : "flex"
            } h-14 px-3 md:px-5 ${homeHeader ? "bg-white dark:bg-[#111114]" : "border-b border-[#EAECF0] dark:border-[#222227] bg-white dark:bg-[#111114]"} items-center justify-between gap-2 md:gap-4 sticky top-0 z-30`}
        >
          {!homeHeader ? (
            <div className={`flex items-center gap-2 min-w-0 shrink-0 ${headerRight ? "hidden sm:flex" : ""}`}>
              <span className="text-sm font-semibold text-[#111827] dark:text-white truncate max-w-[120px] sm:max-w-xs">
                {pageTitle || "Meetings"}
              </span>
            </div>
          ) : (
            <div className="flex-1" />
          )}

          {/* Center Global Search Bar with Ctrl + K (non-home pages) */}
          {!homeHeader && (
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
          )}

          {/* Right Action Controls */}
          <div className="flex items-center gap-2 shrink-0">
            {homeHeader && (
              <>
                <div ref={searchRef} className="relative flex items-center">
                  {homeSearchOpen ? (
                    <div className="relative w-52 sm:w-64">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                      <input
                        ref={searchInputRef}
                        type="text"
                        autoFocus
                        value={globalQuery}
                        onFocus={() => setSearchFocused(true)}
                        onChange={(e) => {
                          const val = e.target.value;
                          setGlobalQuery(val);
                          if (val.trim().length < 2) setGlobalHits([]);
                        }}
                        placeholder="Search transcripts..."
                        className="w-full pl-8 pr-7 py-1.5 rounded-lg border border-[#E5E7EB] dark:border-[#2A2A32] bg-[#F9FAFB] dark:bg-[#1A1A20] text-xs focus:outline-none focus:ring-2 focus:ring-[#6E4AFF]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setHomeSearchOpen(false);
                          setGlobalQuery("");
                          setGlobalHits([]);
                        }}
                        aria-label="Close search"
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                      {searchFocused && globalQuery.trim().length >= 2 && (
                        <div className="absolute right-0 left-0 mt-1.5 rounded-xl border border-[#EAECF0] dark:border-[#2A2A32] bg-white dark:bg-[#1A1A20] shadow-xl max-h-80 overflow-y-auto z-50">
                          {globalHits.length === 0 ? (
                            <div className="p-4 text-xs text-slate-500 text-center">
                              No transcript matches found
                            </div>
                          ) : (
                            <div className="divide-y divide-slate-100 dark:divide-[#24242C]">
                              {globalHits.map((hit) => (
                                <button
                                  key={hit.segment_id}
                                  onClick={() => {
                                    setSearchFocused(false);
                                    setHomeSearchOpen(false);
                                    router.push(`/meetings/${hit.meeting_id}?t=${Math.floor(hit.start_time)}`);
                                  }}
                                  className="w-full text-left px-3 py-2 hover:bg-[#F1EFFD]/70 dark:hover:bg-[#23203A] transition"
                                >
                                  <div className="flex items-center justify-between text-xs font-semibold text-[#5B45F8] dark:text-[#9F8CFF]">
                                    <span className="truncate">{hit.meeting_title}</span>
                                    <span className="font-mono text-[11px] text-slate-400 shrink-0 ml-2">
                                      {formatTimestamp(hit.start_time)}
                                    </span>
                                  </div>
                                  <p className="text-[11px] text-slate-600 dark:text-zinc-300 mt-0.5 line-clamp-1">
                                    {hit.speaker_name}: {hit.text}
                                  </p>
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setHomeSearchOpen(true);
                        setSearchFocused(true);
                      }}
                      title="Search transcripts (Ctrl + K)"
                      aria-label="Open global search"
                      className="p-1.5 rounded-lg text-slate-500 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-[#1E1E26] transition"
                    >
                      <Search className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <Link
                  href="/upgrade"
                  className="hidden lg:inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-zinc-300 hover:opacity-90 transition"
                >
                  <span className="px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-[#193B24] text-emerald-700 dark:text-[#4ADE80] font-semibold text-[11px] leading-none">
                    3
                  </span>
                  <span>Free meetings</span>
                </Link>

                <Link
                  href="/upgrade"
                  className="hidden lg:inline-flex items-center px-2.5 py-1 rounded-md border border-emerald-600/40 bg-emerald-50 dark:bg-emerald-950/25 text-emerald-700 dark:text-emerald-400 text-xs font-medium hover:bg-emerald-100 dark:hover:bg-emerald-950/40 transition"
                >
                  Upgrade
                </Link>

                <span className="hidden lg:block h-4 w-px bg-[#EAECF0] dark:bg-[#24242C]" />
              </>
            )}

            {headerRight}

            {!homeHeader && (
              <button
                onClick={() => setInviteOpen(true)}
                className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E5E7EB] dark:border-[#2A2A32] text-xs font-medium text-[#5B45F8] dark:text-[#9F8CFF] hover:bg-slate-50 dark:hover:bg-[#1E1E26] transition"
              >
                <UserPlus className="w-3.5 h-3.5" />
                Invite
              </button>
            )}

            {homeHeader && <NotificationsControl />}

            <div ref={captureMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setCaptureMenuOpen((o) => !o)}
                aria-expanded={captureMenuOpen}
                aria-haspopup="menu"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#6E4AFF] hover:bg-[#5B45F8] text-white text-xs font-semibold shadow-2xs transition"
              >
                {homeHeader ? (
                  <>
                    <Video className="w-3.5 h-3.5" />
                    <span>Capture</span>
                    <ChevronDown className="w-3.5 h-3.5 opacity-80" />
                  </>
                ) : (
                  <>
                    <Plus className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Capture</span>
                  </>
                )}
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

            {!homeHeader && (
              <>
                <button
                  onClick={toggleDark}
                  className="p-1.5 rounded-lg text-slate-500 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-[#1E1E26] transition"
                  title={dark ? "Switch to Light Mode" : "Switch to Dark Mode"}
                  aria-label="Toggle theme"
                >
                  {dark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
                </button>

                <NotificationsControl />
              </>
            )}
          </div>
        </header>

        <main
          className={`flex-1 min-h-0 flex flex-col overflow-hidden ${hideMobileNav ? "" : "pb-16 sm:pb-0"
            }`}
        >
          {children}
        </main>
      </div>

      {/* Dedicated Mobile Bottom Navigation (5 items matching Fireflies mobile app) */}
      {!hideMobileNav && (
        <nav
          aria-label="Mobile navigation"
          className="sm:hidden fixed bottom-0 inset-x-0 z-40 bg-white dark:bg-[#141418] border-t border-[#EAECF0] dark:border-[#24242C] px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] flex items-center justify-around"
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
