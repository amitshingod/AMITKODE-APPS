"use client";

import React, { useState } from "react";
import { Check, Download, ExternalLink } from "lucide-react";
import { cn, formatBytes } from "@/lib/utils";

export type DownloadState = "idle" | "confirming" | "downloading" | "done" | "external";

interface LiveDownloadProps {
  apkUrl?: string | null;
  sizeBytes: number;
  onStartDownload: (onProgress: (pct: number, speedMbps: number) => void) => Promise<{
    mode: "streamed" | "external" | "missing";
    savedLabel?: string;
  }>;
  className?: string;
}

export function LiveDownload({
  apkUrl,
  sizeBytes,
  onStartDownload,
  className,
}: LiveDownloadProps) {
  const [state, setState] = useState<DownloadState>("idle");
  const [progress, setProgress] = useState(0);
  const [speedMbps, setSpeedMbps] = useState(0);
  const [savedLabel, setSavedLabel] = useState("");
  const [indeterminate, setIndeterminate] = useState(false);

  const circumference = 2 * Math.PI * 24;
  const strokeOffset = circumference * (1 - Math.max(0, Math.min(100, progress)) / 100);

  const triggerDownload = async () => {
    setState("downloading");
    setProgress(0);
    setSpeedMbps(0);
    setIndeterminate(true);
    try {
      const result = await onStartDownload((pct, speed) => {
        setIndeterminate(false);
        setProgress(pct);
        setSpeedMbps(speed);
      });
      if (result.mode === "missing") {
        setState("idle");
        return;
      }
      if (result.mode === "external") {
        setState("external");
        setTimeout(() => setState("idle"), 2800);
        return;
      }
      setSavedLabel(result.savedLabel ?? `Saved, ${formatBytes(sizeBytes)}`);
      setProgress(100);
      setState("done");
      setTimeout(() => {
        setState("idle");
        setProgress(0);
      }, 3600);
    } catch {
      setState("idle");
      setProgress(0);
    }
  };

  if (!apkUrl) {
    return (
      <div className={cn("inline-flex h-[50px] items-center rounded-full border border-white/12 bg-white/[0.04] px-5 text-xs text-white/50", className)}>
        No APK download URL attached yet
      </div>
    );
  }

  return (
    <div className={cn("flex flex-col items-start gap-2.5", className)}>
      <div className="relative flex h-[60px] items-center">
        {state === "idle" && (
          <button
            type="button"
            onClick={() => setState("confirming")}
            className="btn-mint h-[54px] min-w-[200px] px-6 text-[15px] font-semibold"
          >
            <Download className="h-4 w-4" />
            <span>
              Download APK{sizeBytes > 0 ? ` · ${formatBytes(sizeBytes)}` : ""}
            </span>
          </button>
        )}

        {state === "confirming" && (
          <div className="flex h-[54px] items-center gap-2.5">
            <button
              type="button"
              onClick={() => setState("idle")}
              className="h-[54px] rounded-full border border-[#FF5D73]/35 bg-[#FF5D73]/14 px-5 text-sm font-medium text-[#FFA6B3] transition-all hover:bg-[#FF5D73]/24 active:scale-95"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={triggerDownload}
              className="h-[54px] rounded-full border border-mint/55 bg-mint/18 px-6 text-sm font-semibold text-[#9BF8D4] shadow-[0_0_24px_-6px_rgba(46,229,157,0.5)] transition-all hover:bg-mint/28 active:scale-95"
            >
              Confirm Download
            </button>
          </div>
        )}

        {state === "downloading" && (
          <div className="flex h-[60px] items-center gap-4 rounded-full border border-mint/35 bg-[#0a0f0d]/90 pl-2 pr-6 shadow-[0_0_32px_-10px_rgba(46,229,157,0.45)] backdrop-blur-2xl">
            <div className="relative flex h-12 w-12 items-center justify-center">
              <svg className="h-12 w-12 -rotate-90" viewBox="0 0 56 56">
                <circle
                  cx="28"
                  cy="28"
                  r="24"
                  fill="none"
                  stroke="rgba(255,255,255,0.12)"
                  strokeWidth="3.5"
                />
                <circle
                  cx="28"
                  cy="28"
                  r="24"
                  fill="none"
                  stroke="#2EE59D"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={indeterminate ? circumference * 0.65 : strokeOffset}
                  className={cn(
                    "transition-[stroke-dashoffset] duration-150",
                    indeterminate && "animate-spin origin-center"
                  )}
                  style={{ filter: "drop-shadow(0 0 6px rgba(46,229,157,0.7))" }}
                />
              </svg>
              <span className="absolute text-[11px] font-semibold tabular-nums text-white">
                {indeterminate ? "..." : `${Math.round(progress)}%`}
              </span>
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-semibold text-white">
                {indeterminate ? "Opening host..." : "Downloading"}
              </span>
              <span className="text-xs tabular-nums text-mint/90">
                {indeterminate
                  ? "Direct APK host"
                  : speedMbps > 0
                  ? `${speedMbps.toFixed(1)} MB/s`
                  : "Connecting..."}
              </span>
            </div>
          </div>
        )}

        {(state === "done" || state === "external") && (
          <div className="flex h-[54px] items-center gap-2.5 rounded-full border border-mint/55 bg-mint/14 px-6 text-[15px] font-semibold text-mint shadow-[0_0_28px_-8px_rgba(46,229,157,0.55)] backdrop-blur-2xl animate-fade-up">
            {state === "external" ? <ExternalLink className="h-4 w-4" /> : <Check className="h-5 w-5" />}
            <span>{state === "external" ? "Download Opened" : savedLabel}</span>
          </div>
        )}
      </div>
    </div>
  );
}
