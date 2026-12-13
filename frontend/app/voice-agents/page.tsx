"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowUp,
  Bot,
  ChevronDown,
  Clock,
  Layers,
  Lightbulb,
  MessageSquare,
  Mic,
  Plus,
  Search,
  TrendingUp,
  User,
  Video,
} from "lucide-react";
import AppShell from "@/components/AppShell";
import CreateMeetingModal from "@/components/CreateMeetingModal";
import { useToast } from "@/components/ToastContext";

interface AgentTemplate {
  id: string;
  title: string;
  subtitle: string;
  prompt: string;
  bgColor: string;
  icon: React.ReactNode;
}

const AGENT_TEMPLATES: AgentTemplate[] = [
  {
    id: "screening",
    title: "Screening interview",
    subtitle: "Assess candidate skills",
    prompt: "Screen candidates for a remote sales role and score each one",
    bgColor: "#EC4899",
    icon: <User className="w-4 h-4 text-white" />,
  },
  {
    id: "discovery",
    title: "Discovery call",
    subtitle: "Qualify prospects",
    prompt: "Run a B2B SaaS discovery call to qualify budget, authority, need, and timeline",
    bgColor: "#10B981",
    icon: <Search className="w-4 h-4 text-white" />,
  },
  {
    id: "checkin",
    title: "Progress check-in",
    subtitle: "Surface blockers",
    prompt: "Conduct a weekly engineering sprint check-in and surface blockers",
    bgColor: "#6E4AFF",
    icon: <Clock className="w-4 h-4 text-white" />,
  },
  {
    id: "testimonial",
    title: "User testimonial",
    subtitle: "Capture customer stories",
    prompt: "Interview a customer to capture concrete ROI metrics and testimonial quotes",
    bgColor: "#3B82F6",
    icon: <MessageSquare className="w-4 h-4 text-white" />,
  },
  {
    id: "review",
    title: "Performance review",
    subtitle: "Goals and feedback",
    prompt: "Guide a quarterly performance review covering wins, goals, and growth areas",
    bgColor: "#0EA5E9",
    icon: <TrendingUp className="w-4 h-4 text-white" />,
  },
  {
    id: "research",
    title: "User research",
    subtitle: "Uncover product insights",
    prompt: "Conduct a user research interview to uncover workflow friction and feature requests",
    bgColor: "#F97316",
    icon: <Lightbulb className="w-4 h-4 text-white" />,
  },
];

export default function VoiceAgentsPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [prompt, setPrompt] = useState(
    "Screen candidates for a remote sales role and score each one"
  );
  const [selectedAgent, setSelectedAgent] = useState("Auto");
  const [agentMenuOpen, setAgentMenuOpen] = useState(false);
  const [modeMenuOpen, setModeMenuOpen] = useState(false);
  const [createdPreview, setCreatedPreview] = useState<string | null>(null);
  const [liveBotOpen, setLiveBotOpen] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) return;
    setCreatedPreview(prompt.trim());
    toast("Voice Agent draft preview generated (Demo mode — live voice calls are simulated).", "info");
  };

  return (
    <AppShell pageTitle="Voice Agents">
      <div className="flex-1 overflow-y-auto bg-[var(--bg-canvas)]">
        <div className="max-w-2xl mx-auto px-4 py-5 md:py-8 space-y-5">
          {/* Top Bar: Switch voice agent + New agent */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold text-[var(--text-primary)]">Voice Agents</h1>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-[var(--bg-muted)] text-[var(--text-muted)]">
                0
              </span>
            </div>

            <div className="flex items-center gap-2 relative">
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setAgentMenuOpen((o) => !o)}
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] text-xs font-medium text-[var(--text-secondary)] hover:border-[#6E4AFF] transition"
                >
                  <span>Switch voice agent</span>
                  <ChevronDown className="w-3.5 h-3.5" />
                </button>
                {agentMenuOpen && (
                  <div className="absolute right-0 mt-1.5 w-56 rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] shadow-xl p-1.5 z-30 text-xs space-y-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        setAgentMenuOpen(false);
                        setLiveBotOpen(true);
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-[var(--bg-muted)] text-left font-medium text-[#6E4AFF]"
                    >
                      <Video className="w-3.5 h-3.5" />
                      <span>Invite Fred Bot to Live Call</span>
                    </button>
                    {AGENT_TEMPLATES.slice(0, 3).map((tpl) => (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => {
                          setPrompt(tpl.prompt);
                          setCreatedPreview(null);
                          setAgentMenuOpen(false);
                        }}
                        className="w-full text-left px-3 py-2 rounded-lg hover:bg-[var(--bg-muted)] text-[var(--text-primary)]"
                      >
                        {tpl.title}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  setPrompt("");
                  setCreatedPreview(null);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#6E4AFF] hover:bg-[#5B45F8] text-white text-xs font-semibold transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New agent</span>
              </button>
            </div>
          </div>

          {/* Purple-outlined Prompt Box (matching Image 3) */}
          <form
            onSubmit={handleSubmit}
            className="rounded-2xl border border-[#6E4AFF] ring-1 ring-[#6E4AFF]/30 bg-white dark:bg-[#1A1A20] p-4 shadow-sm space-y-3"
          >
            <textarea
              rows={3}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Screen candidates for a remote sales role and score each one"
              className="w-full resize-none bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
            />
            <div className="flex items-center justify-between pt-1">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setPrompt("")}
                  title="Clear prompt"
                  className="p-2 rounded-lg text-slate-400 hover:bg-[var(--bg-muted)] transition"
                >
                  <Plus className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => toast("Template library shown below.", "info")}
                  title="Templates"
                  className="p-2 rounded-lg text-slate-400 hover:bg-[var(--bg-muted)] transition"
                >
                  <Layers className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center gap-2 relative">
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setModeMenuOpen((o) => !o)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-muted)]"
                  >
                    <span>{selectedAgent}</span>
                    <ChevronDown className="w-3 h-3" />
                  </button>
                  {modeMenuOpen && (
                    <div className="absolute right-0 bottom-full mb-1.5 w-36 rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] shadow-xl p-1 z-30 text-xs">
                      {["Auto", "Structured", "Conversational"].map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => {
                            setSelectedAgent(m);
                            setModeMenuOpen(false);
                          }}
                          className={`w-full text-left px-2.5 py-1.5 rounded-lg ${
                            selectedAgent === m
                              ? "bg-[#F1EFFD] dark:bg-[#23203A] text-[#6E4AFF] font-semibold"
                              : "hover:bg-[var(--bg-muted)]"
                          }`}
                        >
                          {m}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => toast("Live voice microphone is simulated in this demo.", "info")}
                  aria-label="Voice input"
                  className="p-2 rounded-lg text-slate-400 hover:bg-[var(--bg-muted)] transition"
                >
                  <Mic className="w-4 h-4" />
                </button>
                <button
                  type="submit"
                  aria-label="Create voice agent"
                  className="w-8 h-8 rounded-lg bg-[#6E4AFF] hover:bg-[#5B45F8] text-white flex items-center justify-center transition"
                >
                  <ArrowUp className="w-4 h-4" />
                </button>
              </div>
            </div>
          </form>

          {createdPreview && (
            <div className="rounded-xl border border-[#6E4AFF]/40 bg-[#F1EFFD]/60 dark:bg-[#23203A]/60 p-3.5 text-xs space-y-1">
              <div className="flex items-center gap-1.5 font-semibold text-[#6E4AFF]">
                <Bot className="w-4 h-4" />
                Voice Agent Script Preview (Simulated Demo)
              </div>
              <p className="text-[var(--text-secondary)]">
                Objective: &ldquo;{createdPreview}&rdquo; ({selectedAgent} mode). Live outbound voice
                calling requires external telephony APIs outside assignment scope.
              </p>
            </div>
          )}

          {/* 6 Template Cards (exact order, icons, colors, and subtitles from Image 3) */}
          <div className="space-y-2.5 pb-6">
            {AGENT_TEMPLATES.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => {
                  setPrompt(tpl.prompt);
                  setCreatedPreview(null);
                }}
                className="w-full flex items-center gap-3.5 p-3.5 rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] hover:border-[#6E4AFF] transition text-left"
              >
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                  style={{ backgroundColor: tpl.bgColor }}
                >
                  {tpl.icon}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[var(--text-primary)]">{tpl.title}</p>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">{tpl.subtitle}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
      <CreateMeetingModal
        open={liveBotOpen}
        initialTab="live"
        onClose={() => setLiveBotOpen(false)}
        onCreated={(m) => router.push(`/meetings/${m.id}`)}
      />
    </AppShell>
  );
}
