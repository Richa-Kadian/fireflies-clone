"use client";

import React, { useState } from "react";
import { Check, CheckCircle2, Sparkles, Zap } from "lucide-react";
import AppShell from "@/components/AppShell";
import { useToast } from "@/components/ToastContext";

interface PlanDef {
  name: string;
  badge?: string;
  verified?: boolean;
  description: string;
  monthlyPrice: string;
  annualPrice: string;
  originalPrice?: string;
  periodLabel: string;
  featuresTitle?: string;
  features: string[];
  isCurrent?: boolean;
}

const PLANS: PlanDef[] = [
  {
    name: "Free",
    verified: true,
    description: "For individuals starting with Fireflies",
    monthlyPrice: "$0",
    annualPrice: "$0",
    periodLabel: "Free forever",
    featuresTitle: "Features",
    features: [
      "Unlimited local transcript uploads*",
      "Limited AI summaries",
      "400 minutes of local demo storage",
      "Record Zoom, GMeet, MS Teams (Demo)",
      "Transcription in 100+ languages",
    ],
    isCurrent: true,
  },
  {
    name: "Pro",
    description: "Best suited for individuals and small teams",
    monthlyPrice: "$10",
    annualPrice: "$7",
    originalPrice: "$10",
    periodLabel: "Per seat/month billed",
    featuresTitle: "Everything in Free, plus",
    features: [
      "Unlimited transcription",
      "Unlimited AI summaries",
      "8,000 mins of storage/seat",
      "Capture meeting video",
      "Download transcripts, summaries, recordings",
      "Personal Assistant & Email Assistant",
    ],
  },
  {
    name: "Business",
    badge: "POPULAR",
    description: "Manage your fast growing team or business",
    monthlyPrice: "$19",
    annualPrice: "$13.30",
    originalPrice: "$19",
    periodLabel: "Per seat/month billed",
    featuresTitle: "Everything in Pro, plus",
    features: [
      "Unlimited transcription & storage",
      "Multi-language mode",
      "Conversation intelligence",
      "Team analytics (For admins)",
      "Unlimited public & private channels",
    ],
  },
  {
    name: "Enterprise",
    description: "For advanced security, control & support",
    monthlyPrice: "$39",
    annualPrice: "$27.30",
    originalPrice: "$39",
    periodLabel: "Per seat/month billed",
    featuresTitle: "Everything in Business, plus",
    features: [
      "Unlimited transcription & storage",
      "Rules engine",
      "Super admin role",
      "Custom data retention",
      "Transcript + Summary only mode",
    ],
  },
];

export default function UpgradePage() {
  const { toast } = useToast();
  const [billing, setBilling] = useState<"monthly" | "annual">("annual");

  return (
    <AppShell pageTitle="Plan">
      <div className="flex-1 overflow-y-auto bg-[var(--bg-canvas)]">
        <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
          <div className="text-center space-y-2.5">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-500 text-[11px] font-semibold">
              <Zap className="w-3.5 h-3.5" />
              Educational Demo — No Real Payments
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
              You are on the <span className="text-[#6E4AFF]">Free</span> plan
            </h1>
            <p className="text-xs text-[var(--text-muted)]">
              You need to upgrade your plan to perform this action. (Simulated billing preview)
            </p>

            {/* MONTHLY | ANNUAL 40% OFF toggle */}
            <div className="pt-2 flex justify-center">
              <div className="inline-flex items-center rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] p-1 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setBilling("monthly")}
                  className={`px-4 py-1.5 rounded-lg transition ${
                    billing === "monthly"
                      ? "bg-[var(--bg-muted)] text-[var(--text-primary)]"
                      : "text-[var(--text-muted)]"
                  }`}
                >
                  MONTHLY
                </button>
                <button
                  type="button"
                  onClick={() => setBilling("annual")}
                  className={`px-4 py-1.5 rounded-lg flex items-center gap-2 transition ${
                    billing === "annual"
                      ? "bg-[var(--bg-muted)] text-[var(--text-primary)]"
                      : "text-[var(--text-muted)]"
                  }`}
                >
                  <span>ANNUAL</span>
                  <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-500 text-[10px] font-bold">
                    40% OFF
                  </span>
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {PLANS.map((plan) => {
              const displayPrice = billing === "annual" ? plan.annualPrice : plan.monthlyPrice;
              return (
                <div
                  key={plan.name}
                  className={`rounded-2xl border p-5 flex flex-col justify-between gap-5 bg-[var(--bg-surface)] ${
                    plan.badge
                      ? "border-[#6E4AFF] ring-1 ring-[#6E4AFF]/30 shadow-lg"
                      : "border-[var(--border)]"
                  }`}
                >
                  <div className="space-y-4">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <h2 className="text-lg font-bold text-[#6E4AFF]">{plan.name}</h2>
                          {plan.verified && (
                            <CheckCircle2 className="w-4 h-4 text-[#6E4AFF] fill-[#6E4AFF]/15" />
                          )}
                        </div>
                        {plan.badge && (
                          <span className="px-2 py-0.5 rounded bg-[#6E4AFF]/15 text-[#6E4AFF] text-[10px] font-bold">
                            {plan.badge}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[var(--text-muted)] mt-1.5 min-h-[32px]">
                        {plan.description}
                      </p>

                      <div className="mt-4 flex items-baseline gap-2">
                        <span className="text-2xl font-bold text-[var(--text-primary)]">
                          {displayPrice}
                        </span>
                        {billing === "annual" && plan.originalPrice && (
                          <span className="text-sm text-[var(--text-muted)] line-through">
                            {plan.originalPrice}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                        {plan.isCurrent
                          ? plan.periodLabel
                          : `${plan.periodLabel} ${billing === "annual" ? "annually" : "monthly"}`}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-[var(--border)] space-y-2.5">
                      <p className="text-[11px] font-semibold text-[var(--text-secondary)]">
                        {plan.featuresTitle}
                      </p>
                      <ul className="space-y-2 text-xs text-[var(--text-secondary)]">
                        {plan.features.map((f) => (
                          <li key={f} className="flex items-start gap-2">
                            <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                            <span>{f}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={plan.isCurrent}
                    onClick={() =>
                      toast(
                        `Educational demo — ${plan.name} plan upgrades are simulated without real payments.`,
                        "info"
                      )
                    }
                    className={`w-full py-2.5 rounded-xl text-xs font-semibold transition flex items-center justify-center gap-1.5 ${
                      plan.isCurrent
                        ? "bg-[var(--bg-muted)] text-[var(--text-muted)] cursor-not-allowed"
                        : "bg-[#6E4AFF] hover:bg-[#5B45F8] text-white"
                    }`}
                  >
                    {!plan.isCurrent && <Sparkles className="w-3.5 h-3.5" />}
                    <span>{plan.isCurrent ? "Current" : "Upgrade"}</span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
