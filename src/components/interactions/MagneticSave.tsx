"use client";

import React, { useRef, useState } from "react";
import { Bookmark } from "lucide-react";
import { cn } from "@/lib/utils";

interface MagneticSaveProps {
  saved: boolean;
  onToggle: () => void;
  compact?: boolean;
  className?: string;
}

export function MagneticSave({
  saved,
  onToggle,
  compact = false,
  className,
}: MagneticSaveProps) {
  const ref = useRef<HTMLButtonElement | null>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [pulse, setPulse] = useState(false);

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const dx = e.clientX - (rect.left + rect.width / 2);
    const dy = e.clientY - (rect.top + rect.height / 2);
    setOffset({ x: dx * 0.16, y: dy * 0.22 });
  };

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setPulse(true);
    onToggle();
    setTimeout(() => setPulse(false), 450);
  };

  return (
    <button
      ref={ref}
      type="button"
      aria-pressed={saved}
      aria-label={saved ? "Remove bookmark" : "Save app"}
      onPointerMove={handlePointerMove}
      onPointerLeave={() => setOffset({ x: 0, y: 0 })}
      onClick={handleClick}
      className={cn(
        "relative inline-flex items-center justify-center gap-2 rounded-full border font-medium transition-all duration-300 select-none overflow-hidden",
        compact ? "h-9 w-9 p-0" : "h-[54px] px-5 text-sm",
        saved
          ? "border-white/35 bg-white/[0.15] text-white shadow-[0_0_24px_-6px_rgba(255,255,255,0.45)]"
          : "border-white/15 bg-white/[0.05] text-white/80 hover:border-white/30 hover:bg-white/[0.1]",
        pulse && "scale-105",
        className
      )}
      style={{
        transform: `translate3d(${offset.x}px, ${offset.y}px, 0) ${pulse ? "scale(1.06)" : "scale(1)"}`,
        transitionTimingFunction: "cubic-bezier(0.22, 1.45, 0.36, 1)",
      }}
    >
      <Bookmark
        className={cn(
          compact ? "h-4 w-4" : "h-4.5 w-4.5",
          "transition-transform duration-300",
          saved && "scale-110 fill-white text-white"
        )}
      />
      {!compact && <span>{saved ? "Saved" : "Save"}</span>}
    </button>
  );
}
