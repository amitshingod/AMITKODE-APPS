"use client";

import React, { useState } from "react";
import { Flame, Heart, Sparkles, Star, ThumbsUp } from "lucide-react";
import type { ReactionType } from "@/lib/types";
import { cn } from "@/lib/utils";

interface ReactionDockProps {
  counts: Record<ReactionType, number>;
  activeReactions?: ReactionType[];
  onReact: (reaction: ReactionType) => void;
  compact?: boolean;
  className?: string;
}

const ITEMS: {
  key: ReactionType;
  label: string;
  color: string;
  glow: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { key: "love", label: "Love", color: "#FF4560", glow: "rgba(255,69,96,0.45)", icon: Heart },
  { key: "fire", label: "Fire", color: "#FF8A2B", glow: "rgba(255,138,43,0.45)", icon: Flame },
  { key: "star", label: "Star", color: "#FFD13B", glow: "rgba(255,209,59,0.45)", icon: Star },
  { key: "like", label: "Like", color: "#3B9EFF", glow: "rgba(59,158,255,0.45)", icon: ThumbsUp },
  { key: "sparkles", label: "Spark", color: "#A86EFF", glow: "rgba(168,110,255,0.45)", icon: Sparkles },
];

export function ReactionDock({
  counts,
  activeReactions = [],
  onReact,
  compact = false,
  className,
}: ReactionDockProps) {
  const [burstKey, setBurstKey] = useState<string | null>(null);
  const [rippleColor, setRippleColor] = useState<string>("#FF4560");

  const total = Object.values(counts).reduce((a, b) => a + b, 0);

  const handleClick = (key: ReactionType, color: string) => {
    setRippleColor(color);
    setBurstKey(`${key}-${Date.now()}`);
    onReact(key);
    setTimeout(() => setBurstKey(null), 550);
  };

  return (
    <div className={cn("inline-flex flex-wrap items-center gap-2", className)}>
      {ITEMS.map((item) => {
        const Icon = item.icon;
        const active = activeReactions.includes(item.key);
        const count = counts[item.key] ?? 0;
        const isBursting = burstKey?.startsWith(`${item.key}-`);
        return (
          <button
            key={item.key}
            type="button"
            aria-label={`${item.label} reaction (${count})`}
            aria-pressed={active}
            onClick={() => handleClick(item.key, item.color)}
            className={cn(
              "group relative inline-flex items-center gap-1.5 rounded-full border transition-all duration-300 active:scale-90",
              compact ? "h-8 px-2.5 text-[11px]" : "h-9 px-3 text-xs",
              active
                ? "border-white/25 bg-white/[0.12] text-white"
                : "border-white/10 bg-white/[0.04] text-white/65 hover:border-white/20 hover:bg-white/[0.08]"
            )}
            style={{
              boxShadow: active ? `0 0 18px -4px ${item.glow}` : undefined,
              transitionTimingFunction: "cubic-bezier(0.22, 1.4, 0.36, 1)",
            }}
          >
            {isBursting && (
              <span
                className="pointer-events-none absolute inset-0 rounded-full animate-ping opacity-40"
                style={{ backgroundColor: item.color }}
              />
            )}
            <Icon
              className={cn(
                compact ? "h-3.5 w-3.5" : "h-4 w-4",
                "transition-transform duration-300 group-hover:scale-125"
              )}
              aria-hidden="true"
            />
            <span
              className="tabular-nums font-medium"
              style={{ color: active ? item.color : undefined }}
            >
              {count}
            </span>
          </button>
        );
      })}

      {/* Floating liquid counter pill */}
      {!compact && (
        <div
          className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.05] px-3.5 text-xs font-semibold tabular-nums text-white/90 transition-shadow duration-500"
          style={{
            boxShadow: burstKey ? `0 0 22px -4px ${rippleColor}` : undefined,
          }}
        >
          <Heart className="h-3.5 w-3.5 text-[#FF4560]" fill="#FF4560" />
          <span>{total}</span>
        </div>
      )}
    </div>
  );
}
