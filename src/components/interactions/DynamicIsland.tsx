"use client";

import React from "react";
import { AlertTriangle, Bell, CheckCircle2, Download, Sparkles, X } from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { cn } from "@/lib/utils";

export function DynamicIsland() {
  const { islandAlert, dismissIsland } = useStore();

  const toneMap = {
    mint: { ring: "border-mint/45", glow: "shadow-[0_12px_40px_-10px_rgba(46,229,157,0.45)]", dot: "bg-mint", text: "text-mint" },
    sky: { ring: "border-sky/45", glow: "shadow-[0_12px_40px_-10px_rgba(56,189,248,0.45)]", dot: "bg-sky", text: "text-sky" },
    gold: { ring: "border-gold/45", glow: "shadow-[0_12px_40px_-10px_rgba(255,194,77,0.4)]", dot: "bg-gold", text: "text-gold" },
    danger: { ring: "border-danger/45", glow: "shadow-[0_12px_40px_-10px_rgba(255,93,115,0.45)]", dot: "bg-danger", text: "text-[#FFA6B3]" },
    neutral: { ring: "border-white/20", glow: "shadow-[0_12px_36px_-10px_rgba(0,0,0,0.9)]", dot: "bg-white/60", text: "text-white/90" },
  };

  if (!islandAlert) {
    return null;
  }

  const tone = toneMap[islandAlert.tone];
  const Icon =
    islandAlert.kind === "download"
      ? Download
      : islandAlert.kind === "approval"
      ? CheckCircle2
      : islandAlert.kind === "version"
      ? Sparkles
      : islandAlert.tone === "danger"
      ? AlertTriangle
      : Bell;

  return (
    <div className="fixed left-1/2 top-[72px] z-50 w-[min(380px,calc(100vw-24px))] -translate-x-1/2">
      <div
        role="status"
        aria-live="polite"
        className={cn(
          "relative flex min-h-[56px] w-full items-center gap-3 overflow-hidden rounded-[28px] border bg-[#08090d]/95 px-4 py-2.5 backdrop-blur-2xl transition-all duration-400 animate-fade-up",
          tone.ring,
          tone.glow
        )}
      >
        <div
          className={cn(
            "flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/[0.08]",
            tone.text
          )}
        >
          <Icon className="h-4.5 w-4.5" />
        </div>

        <div className="min-w-0 flex-1">
          <div className="truncate text-[13.5px] font-semibold leading-tight text-white">
            {islandAlert.title}
          </div>
          {islandAlert.subtitle && (
            <div className="mt-0.5 truncate text-[11.5px] text-white/55">
              {islandAlert.subtitle}
            </div>
          )}
          {typeof islandAlert.progress === "number" && (
            <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-mint transition-[width] duration-150"
                style={{ width: `${Math.max(0, Math.min(100, islandAlert.progress))}%` }}
              />
            </div>
          )}
        </div>

        {/* Live 3-bar pulse indicator */}
        <div className="flex h-5 items-end gap-[3px] px-1" aria-hidden="true">
          <span className={cn("w-[3px] h-2 rounded-full animate-pulse", tone.dot)} />
          <span className={cn("w-[3px] h-4 rounded-full animate-pulse [animation-delay:120ms]", tone.dot)} />
          <span className={cn("w-[3px] h-2.5 rounded-full animate-pulse [animation-delay:240ms]", tone.dot)} />
        </div>

        <button
          type="button"
          onClick={dismissIsland}
          aria-label="Dismiss notification"
          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-white/40 transition-colors hover:bg-white/10 hover:text-white"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
