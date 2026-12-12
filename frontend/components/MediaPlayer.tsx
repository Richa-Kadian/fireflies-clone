"use client";

import React from "react";
import {
  Download,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Star,
  ThumbsDown,
  ThumbsUp,
  VideoOff,
  Volume2,
  VolumeX,
} from "lucide-react";
import { formatTimestamp } from "@/lib/format";

interface MediaPlayerProps {
  currentTime: number;
  duration: number;
  isPlaying: boolean;
  playbackRate: number;
  muted: boolean;
  hasRealAudio?: boolean;
  isVideo?: boolean;
  activeSpeaker?: string;
  exportUrl?: string;
  variant?: "desktop" | "mobile";
  onTogglePlay: () => void;
  onSeek: (time: number) => void;
  onChangeRate: (rate: number) => void;
  onToggleMute: () => void;
  onHighlightActive?: () => void;
}

const RATES = [1, 1.25, 1.5, 2];

export default function MediaPlayer({
  currentTime,
  duration,
  isPlaying,
  playbackRate,
  muted,
  hasRealAudio = false,
  isVideo = false,
  activeSpeaker,
  exportUrl,
  variant = "desktop",
  onTogglePlay,
  onSeek,
  onChangeRate,
  onToggleMute,
  onHighlightActive,
}: MediaPlayerProps) {
  const safeDuration = Math.max(duration, 1);
  const clampedTime = Math.min(Math.max(0, currentTime), safeDuration);
  const progressPct = Math.min(100, Math.max(0, (clampedTime / safeDuration) * 100));

  const cycleRate = () => {
    const idx = RATES.indexOf(playbackRate);
    const next = RATES[(idx + 1) % RATES.length];
    onChangeRate(next);
  };

  if (variant === "mobile") {
    return (
      <div className="bg-black text-white px-4 pt-3 pb-4 space-y-3 shrink-0">
        {/* Top row: 1x speed + video/mute indicator */}
        <div className="flex items-center justify-between text-xs text-zinc-300">
          <button
            type="button"
            onClick={cycleRate}
            className="px-2 py-0.5 rounded bg-zinc-900 font-semibold hover:bg-zinc-800"
          >
            {playbackRate}x
          </button>
          <div className="flex items-center gap-2">
            <span className="text-[10px] text-zinc-400">
              {hasRealAudio ? (isVideo ? "Video" : "Audio") : "Simulated"}
            </span>
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? "Unmute" : "Mute"}
              className="p-1 text-zinc-400 hover:text-white"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : !isVideo ? <VideoOff className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Center transport: -5s, Play/Pause, +15s */}
        <div className="flex items-center justify-center gap-8 py-1">
          <button
            type="button"
            onClick={() => onSeek(Math.max(0, clampedTime - 5))}
            aria-label="Rewind 5 seconds"
            className="flex flex-col items-center text-zinc-300 hover:text-white"
          >
            <RotateCcw className="w-5 h-5" />
            <span className="text-[9px] -mt-3.5 font-bold">5</span>
          </button>

          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? "Pause" : "Play"}
            className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center"
          >
            {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
          </button>

          <button
            type="button"
            onClick={() => onSeek(Math.min(safeDuration, clampedTime + 15))}
            aria-label="Forward 15 seconds"
            className="flex flex-col items-center text-zinc-300 hover:text-white"
          >
            <RotateCw className="w-5 h-5" />
            <span className="text-[9px] -mt-3.5 font-bold">15</span>
          </button>
        </div>

        {/* Timestamp + Purple/Gray Seek Bar with White Handle */}
        <div className="space-y-1.5">
          <div className="text-xs font-mono text-zinc-300">
            {formatTimestamp(clampedTime)} <span className="text-zinc-500">/ {formatTimestamp(safeDuration)}</span>
          </div>
          <div className="relative h-4 flex items-center">
            <div className="w-full h-1 rounded-full bg-zinc-700 overflow-hidden">
              <div className="h-full bg-[#6E4AFF]" style={{ width: `${progressPct}%` }} />
            </div>
            <div
              className="w-3.5 h-3.5 rounded-full bg-white shadow-md absolute -translate-x-1/2 pointer-events-none"
              style={{ left: `${progressPct}%` }}
            />
            <input
              type="range"
              min={0}
              max={safeDuration}
              step={0.5}
              value={clampedTime}
              onChange={(e) => onSeek(Number(e.target.value))}
              aria-label="Mobile seek audio timeline"
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative border-t border-[#EAECF0] dark:border-[#24242C] bg-white dark:bg-[#141418] shrink-0">
      {/* Full-width top seek bar */}
      <div className="relative w-full h-1.5 bg-slate-100 dark:bg-[#24242C] group cursor-pointer">
        <div
          className="h-full bg-[#6E4AFF] transition-all duration-100"
          style={{ width: `${progressPct}%` }}
        />
        <input
          type="range"
          min={0}
          max={safeDuration}
          step={0.5}
          value={clampedTime}
          onChange={(e) => onSeek(Number(e.target.value))}
          aria-label="Seek audio timeline"
          className="absolute inset-0 w-full h-3 -top-1 opacity-0 cursor-pointer"
        />
      </div>

      {/* Fireflies Player Controls Row */}
      <div className="px-4 md:px-6 h-14 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 min-w-[140px]">
          <span className="text-xs font-mono text-slate-600 dark:text-zinc-300">
            {formatTimestamp(clampedTime)} <span className="text-slate-400">/ {formatTimestamp(safeDuration)}</span>
          </span>
          <span
            title={hasRealAudio ? "Playing stored meeting media" : "Simulated timeline playback"}
            className="hidden sm:inline-block px-1.5 py-0.5 rounded text-[10px] font-medium bg-slate-100 dark:bg-[#24242C] text-slate-500 dark:text-zinc-400"
          >
            {hasRealAudio ? (isVideo ? "Real Video" : "Sample Audio") : "Simulated"}
          </span>
          {activeSpeaker && (
            <span className="hidden md:inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#F1EFFD] dark:bg-[#23203A] text-[#5B45F8] dark:text-[#9F8CFF] truncate max-w-[140px]">
              <span className={`w-1.5 h-1.5 rounded-full bg-[#6E4AFF] ${isPlaying ? "animate-ping" : ""}`} />
              {activeSpeaker}
            </span>
          )}
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={cycleRate}
            className="px-2 py-1 rounded text-xs font-semibold text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-[#1E1E26] transition"
            title="Playback speed"
          >
            {playbackRate}x
          </button>

          <button
            type="button"
            onClick={() => onSeek(Math.max(0, clampedTime - 10))}
            className="p-1.5 rounded-full text-slate-500 hover:text-slate-800 dark:hover:text-zinc-200 hover:bg-slate-100 dark:hover:bg-[#1E1E26] transition"
            title="Rewind 10s"
            aria-label="Rewind 10 seconds"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onTogglePlay}
            className="w-9 h-9 rounded-full bg-[#6E4AFF] hover:bg-[#5B45F8] text-white flex items-center justify-center shadow-sm transition"
            title={isPlaying ? "Pause" : "Play"}
            aria-label={isPlaying ? "Pause" : "Play"}
          >
            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
          </button>

          <button
            type="button"
            onClick={() => onSeek(Math.min(safeDuration, clampedTime + 10))}
            className="p-1.5 rounded-full text-slate-500 hover:text-slate-800 dark:hover:text-zinc-200 hover:bg-slate-100 dark:hover:bg-[#1E1E26] transition"
            title="Forward 10s"
            aria-label="Forward 10 seconds"
          >
            <RotateCw className="w-4 h-4" />
          </button>

          {exportUrl && (
            <a
              href={exportUrl}
              className="p-1.5 rounded-full text-slate-500 hover:text-slate-800 dark:hover:text-zinc-200 hover:bg-slate-100 dark:hover:bg-[#1E1E26] transition"
              title="Download transcript (.md)"
              aria-label="Download transcript"
            >
              <Download className="w-4 h-4" />
            </a>
          )}
        </div>

        <div className="flex items-center gap-1.5 min-w-[100px] justify-end">
          <button
            type="button"
            onClick={onToggleMute}
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 dark:hover:text-zinc-200 hover:bg-slate-100 dark:hover:bg-[#1E1E26] transition"
            title={muted ? "Unmute" : "Mute"}
            aria-label={muted ? "Unmute" : "Mute"}
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          {onHighlightActive && (
            <button
              type="button"
              onClick={onHighlightActive}
              className="p-1.5 rounded-lg text-slate-500 hover:text-amber-500 hover:bg-slate-100 dark:hover:bg-[#1E1E26] transition"
              title="Star active segment"
            >
              <Star className="w-4 h-4" />
            </button>
          )}

          <button
            type="button"
            className="hidden sm:inline-flex p-1.5 rounded-lg text-slate-400 hover:text-emerald-600 hover:bg-slate-100 dark:hover:bg-[#1E1E26] transition"
            title="Helpful summary"
          >
            <ThumbsUp className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            className="hidden sm:inline-flex p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-slate-100 dark:hover:bg-[#1E1E26] transition"
            title="Report issue"
          >
            <ThumbsDown className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
