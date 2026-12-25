"use client";

import React, { useEffect, useState } from "react";
import { Check, X } from "lucide-react";
import { cn } from "@/lib/utils";

interface SplitConfirmProps {
  label: string;
  confirmLabel?: string;
  cancelLabel?: string;
  doneLabel?: string;
  icon?: React.ReactNode;
  variant?: "mint" | "danger";
  onConfirm: () => Promise<void> | void;
  disabled?: boolean;
  className?: string;
}

export function SplitConfirm({
  label,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  doneLabel = "Done",
  icon,
  variant = "mint",
  onConfirm,
  disabled = false,
  className,
}: SplitConfirmProps) {
  const [stage, setStage] = useState<"idle" | "split" | "busy" | "done">("idle");

  useEffect(() => {
    if (stage !== "done") return;
    const t = setTimeout(() => setStage("idle"), 1600);
    return () => clearTimeout(t);
  }, [stage]);

  const handleConfirm = async () => {
    setStage("busy");
    try {
      await onConfirm();
      setStage("done");
    } catch {
      setStage("idle");
    }
  };

  return (
    <div
      className={cn(
        "relative flex h-[54px] w-full max-w-[320px] items-center justify-center select-none",
        className
      )}
    >
      {/* Initial single pill */}
      <button
        type="button"
        disabled={disabled || stage !== "idle"}
        onClick={() => setStage("split")}
        className={cn(
          "absolute inset-0 flex h-[54px] w-full items-center justify-center gap-2 rounded-full border text-sm font-semibold transition-all duration-300 active:scale-[0.97] disabled:opacity-50",
          variant === "danger"
            ? "border-[#FF5D73]/30 bg-[#FF5D73]/12 text-[#FF9AAB] hover:border-[#FF5D73]/55 hover:bg-[#FF5D73]/18"
            : "border-white/15 bg-gradient-to-b from-white/[0.11] to-white/[0.04] text-white/95 shadow-glass hover:border-mint/45 hover:shadow-mint",
          stage === "idle"
            ? "scale-100 opacity-100 pointer-events-auto"
            : "scale-90 opacity-0 pointer-events-none"
        )}
        style={{ transitionTimingFunction: "cubic-bezier(0.22, 1.35, 0.36, 1)" }}
      >
        {icon}
        <span>{label}</span>
      </button>

      {/* Split Cancel + Confirm capsules */}
      <div
        className={cn(
          "absolute inset-0 flex items-center justify-center gap-2.5 transition-all duration-300",
          stage === "split"
            ? "opacity-100 pointer-events-auto"
            : "opacity-0 pointer-events-none"
        )}
      >
        <button
          type="button"
          onClick={() => setStage("idle")}
          className="flex h-[54px] flex-1 items-center justify-center gap-1.5 rounded-full border border-[#FF5D73]/35 bg-[#FF5D73]/14 text-sm font-medium text-[#FFA6B3] shadow-[0_0_24px_-8px_rgba(255,93,115,0.5)] backdrop-blur-xl transition-all duration-300 hover:bg-[#FF5D73]/24 active:scale-95"
          style={{
            transform: stage === "split" ? "translateX(0) scale(1)" : "translateX(28px) scale(0.8)",
            transitionTimingFunction: "cubic-bezier(0.22, 1.4, 0.36, 1)",
          }}
        >
          <X className="h-4 w-4" />
          <span>{cancelLabel}</span>
        </button>
        <button
          type="button"
          onClick={handleConfirm}
          className={cn(
            "flex h-[54px] flex-1 items-center justify-center gap-1.5 rounded-full border text-sm font-semibold backdrop-blur-xl transition-all duration-300 active:scale-95",
            variant === "danger"
              ? "border-[#FF5D73]/55 bg-[#FF5D73]/25 text-white shadow-[0_0_26px_-6px_rgba(255,93,115,0.65)] hover:bg-[#FF5D73]/35"
              : "border-mint/55 bg-mint/18 text-[#9BF8D4] shadow-[0_0_26px_-6px_rgba(46,229,157,0.55)] hover:bg-mint/28"
          )}
          style={{
            transform: stage === "split" ? "translateX(0) scale(1)" : "translateX(-28px) scale(0.8)",
            transitionTimingFunction: "cubic-bezier(0.22, 1.4, 0.36, 1)",
          }}
        >
          <Check className="h-4 w-4" />
          <span>{confirmLabel}</span>
        </button>
      </div>

      {/* Busy / Done merged emerald capsule */}
      <div
        className={cn(
          "pointer-events-none absolute inset-0 flex h-[54px] w-full items-center justify-center gap-2 rounded-full border border-mint/50 bg-mint/14 text-sm font-semibold text-mint shadow-[0_0_30px_-8px_rgba(46,229,157,0.6)] backdrop-blur-xl transition-all duration-300",
          stage === "busy" || stage === "done"
            ? "scale-100 opacity-100"
            : "scale-90 opacity-0"
        )}
        style={{ transitionTimingFunction: "cubic-bezier(0.22, 1.35, 0.36, 1)" }}
      >
        {stage === "busy" ? (
          <>
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-mint/30 border-t-mint" />
            <span>Working...</span>
          </>
        ) : (
          <>
            <Check className="h-4 w-4" />
            <span>{doneLabel}</span>
          </>
        )}
      </div>
    </div>
  );
}
